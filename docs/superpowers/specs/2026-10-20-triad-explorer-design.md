# Triad Explorer: Design Spec

Date: 2026-10-20. Base branch: `feat/practice-triad-marking`. Work branch: `feat/triad-explorer`.
Builds on `2026-10-19-practice-triad-marking-design.md` (closed triads on adjacent strings, `MAX_TRIAD_SPAN`).

## 1. Purpose

The owner studies closed triads on adjacent string sets from a video course (root position, first and second inversion on 6-5-4, 5-4-3, 4-3-2, 3-2-1). The Practice tab only shows one triad, for the prompt it asks. This piece adds a **reference tab** where the owner picks a root, a chord type and a string set and sees the **three inversions at once** on the fretboard, each with its own outline and text tag, to learn how the same triad moves up the neck as it is inverted.

## 2. Decisions (agreed with the owner)

- A new fifth tab, "Tríadas" (the existing tabs are not changed).
- Inputs: root (12 notes), chord type (the five Practice types), string set (four sets).
- Output: all three inversions of the chosen triad on the chosen string set, drawn together. No single-inversion filter in this piece.
- The shapes are told apart by a **text tag and an outline** per shape, not by colours. The root stays orange (`role: 'root'`), the other notes keep the existing dot colour. No new colour token.
- The shape rules are exactly those of the practice triad marking: three adjacent strings, bottom note defines the inversion, tones from the lowest string up `R-3-5` / `3-5-R` / `5-R-3`, pitch strictly rising, span at most `MAX_TRIAD_SPAN` (4), an open string counts as fret 0.
- The shape logic is **shared** with `triadVoicing`, not duplicated (see section 4).
- Only the notes of the shapes are drawn (no other chord notes on the neck).
- Respects the global controls already in the app: the 12/24 fret selector (default 12) and the label mode (names, degrees, intervals).

## 3. Scope

In scope: the tab, its three selectors, the shared core function, the outline and tag drawing in `Fretboard`, the empty-state line, tests, status docs.

Out of scope: exercises, grading, saved progress, sevenths and extensions, showing one inversion only, marking shapes in other tabs, keyboard roving focus, a legend of intervals under the board.

## 4. Core (`src/core/practice.ts`, pure, no React or DOM)

Refactor without behaviour change: extract the enumeration used by `triadVoicing` into an internal helper that, given the three required pitch classes by string slot, the lowest string, the allowed fret range and an optional fixed fret for one slot, returns **every valid combination** (strictly rising pitch, span at most `MAX_TRIAD_SPAN`). `triadVoicing` keeps its exact signature and results (it picks the best combination for the fixed root as today; all existing tests, including the pinned 623 count, must pass unchanged).

New exports:

```ts
export const TRIAD_STRING_SETS: readonly number[] = [0, 1, 2, 3]; // lowest core string index of each set

export interface TriadShape {
  readonly inversion: PracticeInversion;
  /** Three core positions, lowest string first. */
  readonly positions: readonly FretPosition[];
  /** The chord tone on each position, same order. */
  readonly tones: readonly ChordTone[];
}

export function triadShapes(
  rootPitchClass: PitchClass,
  quality: PracticeQuality,
  lowestString: number,
  fretCount: 12 | 24,
): readonly TriadShape[];
```

Rules:

- The chord is built with `buildChord(rootNameFor(rootPitchClass, quality), quality)`, so spelling matches Practice.
- For each inversion in `PRACTICE_INVERSIONS` order, return every valid shape with frets in `0..fretCount`, ordered by the lowest fret of the shape. An inversion with no shape contributes nothing.
- `lowestString` outside `0..3` returns an empty array.
- The `tones` array lets the UI label dots by name, degree or interval without recomputing.

## 5. UI

- `src/ui/TriadExplorer.tsx`: props `{ labelMode: DisplayMode; fretCount: 12 | 24 }`. Local state: root pitch class (default 0), quality (default `maj`), string set (default 0, i.e. strings 6-5-4). Selectors reuse the project's control styling; root options are labelled with `rootNameFor` per quality.
- `Fretboard` gains an optional prop `shapes?: readonly FretboardShape[]` with `FretboardShape = { label: string; positions: readonly { string: number; fret: number }[] }`. For each shape it draws, under the dots, a rounded outline through the three dot centres (stroke only, existing `--muted` or `--accent` token) and, above the shape, a text tag with the label. Dots are still drawn from `highlights` as today, built from `TriadShape.tones` (role `root` when the tone degree is `1`).
- App wiring: `Tab` gets `'triads'`; the tablist gets the fifth tab; the tab renders `TriadExplorer` with the global label mode and fret count.
- Empty state: for an inversion with no shape in the visible frets, a line under the board (see section 6).

## 6. Spanish copy (the owner should check this section)

- Tab: `Tríadas`.
- Selector labels: `Raíz`, `Tipo de acorde`, `Grupo de cuerdas`.
- String set options: `Cuerdas 6-5-4`, `Cuerdas 5-4-3`, `Cuerdas 4-3-2`, `Cuerdas 3-2-1` (guitarist numbering: set index 0 is 6-5-4, 3 is 3-2-1).
- Chord type options: the existing `QUALITY_NAMES` capitalized. Shape tags: the existing `INVERSION_NAMES` capitalized (`Posición fundamental`, `Primera inversión`, `Segunda inversión`).
- Empty state: `Sin forma de hasta 5 trastes para la primera inversión en este grupo de cuerdas.` (the inversion name varies; lowercase `INVERSION_NAMES`).
- The no-English guard (`src/app/spanish.test.tsx`) must keep passing and scan the new tab.

## 7. Testing (strict TDD)

Core:

- `triadVoicing` and the 623-prompt pinned counts unchanged after the refactor.
- `triadShapes` for a known case per quality (for example C major on 6-5-4: the three inversions and their positions), each shape on three adjacent strings, rising pitch, right tone per slot, span at most 4, frets within `0..fretCount`.
- A shape appears twice when fretCount is 24 and the pattern repeats an octave higher.
- An inversion with no shape yields no entry; `lowestString` outside `0..3` yields `[]`.
- Consistency: for every prompt of Practice, the shape returned by `triadVoicing` is among `triadShapes` for the same root, quality and set (so the two screens agree).

UI:

- `Fretboard`: one outline and one tag per shape, tags show the given labels, no outline without `shapes`; dots unaffected.
- `TriadExplorer`: default render shows three tagged shapes; changing root, type and set redraws; the root dot is orange; label mode changes the dot labels; the empty-state line appears for a combination known to have no shape; the 24-fret board shows more shapes than the 12-fret one for a known case.
- `App`: the fifth tab exists and renders the explorer; existing tab tests are unchanged.

## 8. Open items for the owner

1. Root names follow the Practice spelling (fewest accidentals: `Db`, `Gb`). Do you prefer the other spelling for some roots?
2. Are the tags readable when two shapes sit close together on the neck?
3. Do you want the interval list of the triad (for example `R, 3, 5`) as text under the board?
