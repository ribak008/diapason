# Key Explorer (Circle of Fifths): Design Spec

Date: 2026-10-19
Status: Draft for owner review.
Parent spec: `2026-10-19-diapason-design.md` (this piece extends it; where they differ, this document wins for the Key Explorer only).
Branch: `feat/key-explorer`, created from `feat/ui-and-chord-tones` (which is not yet merged to `main`).

## 1. Purpose

Let the owner pick a key on a drawn circle of fifths and see, at once: the key's name and signature, its relative key and its two neighbouring keys (IV and V), and the key's seven notes on the fretboard. It is the base for two later pieces (section 8).

- **User:** the owner only; personal study tool.
- **Success criteria:**
  1. Clicking a key on the circle selects it; the selection is visible on the circle and announced to assistive technology.
  2. The fretboard marks exactly the seven notes of the selected key, with the tonic visually distinct, labelled as note names, scale degrees or intervals (same selector as the existing Notes & scales tab).
  3. The panel shows the key name, the key signature (count and accidentals), the relative key, and the IV and V keys.
  4. Note spelling is correct: F major has Bb; F# major has E#.
  5. All 24 keys (12 major, 12 minor) are covered by automated tests.

## 2. Decisions (owner, 2026-10-19)

| # | Decision | Reason |
|---|----------|--------|
| K1 | New third tab, "Key explorer" | Keeps "Notes & scales" uncluttered; later pieces need their own space |
| K2 | The fretboard shows the **seven notes of the key** | Owner choice. Not the 12-notes-by-fifths-distance view |
| K3 | Reuse existing fretboard, label selector and fret-count control | No new fretboard code. Clarification found while planning (2026-10-19): `computeHighlights` and `buildLabelMap` must also accept a spelled root string, because with a numeric root the spelling tie for D# minor (6 sharps vs 6 flats) resolves to Eb minor, contradicting section 4. The label selector is extracted into its own `LabelModeControl` so the Key explorer tab can show it without the root and scale selectors |
| K4 | Minor keys are natural minor (Aeolian) | Matches the relative-minor ring of the circle |

## 3. Scope

### In scope
- A pure `src/core/keys.ts` module describing the 24 keys.
- A `CircleOfFifths` SVG component with an outer ring (major) and an inner ring (relative minor).
- A `KeyExplorer` tab: circle, info panel, fretboard.

### Out of scope (this piece)
Diatonic chords per degree, chord extensions (7th, aug, dis, 9, 11, 13), harmonic suggestions (section 8), harmonic and melodic minor, modes, audio, saving state.

## 4. Core: `src/core/keys.ts` (pure, no React or DOM)

Circle positions run clockwise from the top: position 0 = C, each step is a perfect fifth up.

| Pos | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Major tonic | C | G | D | A | E | B | F# | Db | Ab | Eb | Bb | F |
| Relative minor tonic | A | E | B | F# | C# | G# | D# | Bb | F | C | G | D |
| Signature | 0 | 1 # | 2 # | 3 # | 4 # | 5 # | 6 # | 5 b | 4 b | 3 b | 2 b | 1 b |
| Also written as | | | | | | Cb (7 b) | Gb (6 b) | C# (7 #) | | | | |

Tonic names are fixed strings (not derived from pitch class) so spelling is deterministic. When a position has an alternative spelling, `alternateName` carries it for display only; the notes always use the primary spelling above. Minor alternates: positions 5, 6 and 7 are G# minor / Ab minor, D# minor / Eb minor and Bb minor / A# minor (primary spelling first in each pair at positions 5 and 6; Bb is primary at position 7).

Proposed API:

```ts
export type KeyMode = 'major' | 'minor';

export interface KeyInfo {
  readonly position: number;          // 0-11 on the circle
  readonly mode: KeyMode;
  readonly tonic: string;             // primary spelling, e.g. "F#"
  readonly alternateName: string | null; // e.g. "Gb", display only
  readonly tonicPitchClass: PitchClass;
  readonly name: string;              // "G major", "E minor"
  readonly signature: { count: number; type: 'sharps' | 'flats' | 'none'; accidentals: readonly string[] };
  readonly notes: readonly string[];  // 7 spelled notes, tonic first
  readonly relative: { position: number; mode: KeyMode; tonic: string };
  readonly dominant: { position: number; mode: KeyMode; tonic: string };    // V: position + 1
  readonly subdominant: { position: number; mode: KeyMode; tonic: string }; // IV: position - 1
}

export const CIRCLE_POSITIONS: readonly number[];            // 0..11
export function getKey(position: number, mode: KeyMode): KeyInfo; // throws on invalid position
```

- Notes come from the existing `getScale('major' | 'natural-minor')` and `scaleNotes(tonicString, scale)`; a string tonic fixes the spelling.
- Signature accidentals follow the standard order: sharps F C G D A E B; flats B E A D G C F. `accidentals` is the first `count` of the matching list, with the sharp or flat sign (F#, C#, ...; Bb, Eb, ...). The signature of a minor key is the signature of its relative major.
- Dominant and subdominant keep the mode: the V of E minor is B minor.

## 5. UI

- **`CircleOfFifths.tsx`** (SVG, props: selected `{position, mode}`, `onSelect`). 24 buttons: outer ring major, inner ring minor, laid out clockwise from the top, 30 degrees apart. Each button is focusable, has an `aria-label` (for example `G major, 1 sharp`), and `aria-pressed` reflects the selection. Visual states: selected, relative (same position, other ring), dominant and subdominant (adjacent positions, same ring). Enharmonic positions show both names (for example `F#/Gb`).
- **`KeyExplorer.tsx`**: circle, info panel (name, signature as count plus accidentals, relative key, IV key, V key), then the existing `Fretboard` with highlights from `computeHighlights(tonicPitchClass, scale, mode, fretCount)`.
- **Controls:** reuse `FretCountControl` and a label-mode selector (note names, degrees, intervals). Root and scale selectors are not shown in this tab.
- **State:** `App` gains a third tab and keeps `{position, mode}` for the explorer (default C major). Switching tabs keeps it.
- Styling follows the existing `styles.css`; no new dependencies, fonts or network calls.

## 6. Testing (strict TDD)

- **Core:** for all 12 positions and both modes: the seven notes; signature count, type and accidentals; relative, dominant and subdominant positions and modes; tonic spelling (for example F major contains Bb; F# major contains E#; Bb minor contains Gb); `getKey` throws on position -1 and 12.
- **Component:** `CircleOfFifths` renders 24 buttons with accessible names; clicking one calls `onSelect` with its position and mode; `aria-pressed` follows the selection; keyboard Enter and Space select.
- **App:** open the Key explorer tab, choose G major: the fretboard marks exactly the pitch classes of G A B C D E F#, and only the G positions carry the `root` class (`.note-dot.root`); choose E minor (inner ring): the panel shows the relative key G major.

## 7. Open items

1. Which spelling to show first for the three enharmonic positions is fixed above (B, F#, Db); the owner can ask to flip it.
2. Visual result has not been seen by anyone until the owner runs the app.
3. `feat/ui-and-chord-tones` is not yet merged to `main`; this branch depends on it.

## 8. Roadmap (not part of this piece)

**Piece 2, diatonic chords:** the seven chords of the selected key per degree, as triads and as seventh chords, drawn on the fretboard when chosen.

**Piece 3, extensions and harmonic suggestions:** choose a chord and add 7th, maj7, aug, dis, 9, 11 or 13 to see its notes, degrees and intervals. The owner also asked for **ideas of where to use them** within a key. Shape of each suggestion: context (key and degree), the chord or alteration, a one-line reason, and where it tends to go. Illustrative examples in C major, to be re-verified in that piece's own spec:

- Passing diminished: `C#dim7` between `C` and `Dm`.
- Augmented dominant: `Gaug` (`G7#5`) resolving to `C`, because its `D#` rises to the `E`.
- Major 7th (`Cmaj7`, stable) versus minor 7th (`C7`, wants to move to `F`, since it acts as the V of `F`).
- On IV, the 11th appears as `#11` and is a note of the key (`Fmaj7#11`); a natural 11 clashes with the major third of a major chord, so the app should warn instead of silently allowing it.

Suggestions are rules of thumb, not laws. The app presents them as options to try, each with its reason.

**Other idea from the owner's videos (v1 or v2 undecided):** triad explorer on adjacent string sets (6-5-4, 5-4-3, 4-3-2, 3-2-1) showing root position, first and second inversion.
