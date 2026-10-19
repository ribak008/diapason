# Key Harmony Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the Key explorer tab, add a degree table (note, interval, function, diatonic triad and seventh), curated chord ideas per degree with their reasons, a chord detail, the chosen chord drawn on the fretboard, and a fixed explanation of what IV and V are for.

**Architecture:** A pure `src/core/harmony.ts` builds spelled chords (reusing `CHORD_TEMPLATES` and `spellOnLetter`), derives the diatonic chords by stacking thirds on the key's notes, and holds a data table of ideas. UI: a shared `ToneList`, a `computeChordHighlights` helper, and an extended `KeyExplorer`.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-key-harmony-design.md` (parents: `2026-10-19-key-explorer-design.md`, `2026-10-19-diapason-design.md`)

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root.
- All code, identifiers, comments, UI copy and test names in **English**. UI copy neutral and professional.
- Strict TDD: write the failing test, run it and see it fail for the expected reason, then implement, then see it pass. Test command: `npx vitest run`.
- `src/core` stays pure: no React, no DOM, no Tauri imports, no mutable module state.
- DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)`.
- No external fonts, CDNs or network calls. Native elements with keyboard access.
- Interval notation: perfect = `J`, major = `M`, minor = `m`, augmented = prefix `aug`, diminished = prefix `dis`.
- Chord detection must not change: `CHORD_TEMPLATES` is not modified; the new `maj7#11` quality lives only in `harmony.ts`.
- Idea chords and their notes are computed by the engine; only the `why` and `tendsTo` texts are hand-written, and they are copied verbatim from this plan (spec section 5 content, made key-generic).
- Baseline (verified 2026-10-19 on `feat/key-explorer`): `npx vitest run` -> 18 files, 318 tests pass; `npx tsc --noEmit` exit 0; `npm run build` ok.
- Git: work only on branch `feat/key-harmony`; never commit to another branch. **Every task ends with exactly one commit** in its final "Commit" step, with a conventional-commit subject, staging only the files that task lists. Never push (the controller pushes). Never add Co-Authored-By or AI attribution anywhere.
- Implementers do not edit this plan or its Progress log; the controller does. Do not use Engram.

## Review Focus

1. Spelling consistency in all 24 keys: every tone note of every diatonic chord and every idea parses to its own pitch class, including the keys that need `E#` or fall back to `preferredNoteName` (F# major, D# minor). (Tasks 1 and 2)
2. Diatonic chords in hard keys: the vii° triad of F# major is `E#dim`; D# minor lists `E#dim` and `D#m7`. (Task 1)
3. A chosen chord clears when the key changes; the table keeps working after a tab switch (the explorer remounts, which resets the chosen chord; this is accepted). (Task 4)
4. The fretboard marks exactly the chosen chord's pitch classes and only the chord root carries the `root` class; labels in degrees and intervals are relative to the chord root. (Tasks 3 and 4)
5. Chord detection is unchanged: the template list still has 16 entries and no `maj7#11`. (Task 2)

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/core/intervals.ts` | modify | `'#11' -> 'aug11'` |
| `src/core/intervals.test.ts` | modify | new mapping test |
| `src/core/harmony.ts` | create | `buildChord`, `getDegrees`, ideas data, `explanationFor` |
| `src/core/harmony.test.ts` | create | tables and invariants for all 24 keys |
| `src/ui/ToneList.tsx` | create | shared tone rows (extracted from ChordPanel) |
| `src/ui/ToneList.test.tsx` | create | rows and accessible name |
| `src/ui/ChordPanel.tsx` | modify | use `ToneList` |
| `src/ui/highlights.ts` | modify | add `computeChordHighlights` |
| `src/ui/highlights.test.ts` | modify | chord highlight tests |
| `src/ui/KeyExplorer.tsx` | rewrite | degree table, ideas, chord detail, explanation, fretboard |
| `src/ui/KeyExplorer.test.tsx` | modify | new tests appended |
| `src/app/App.test.tsx` | modify | one integration test |
| `src/app/styles.css` | modify | styles for the new sections |

Task order matters: 1 -> 2 -> 3 -> 4 (Task 5 is the controller's verification and review).

---

### Task 1: Chord engine and diatonic degrees

**Files:**
- Modify: `src/core/intervals.ts`, `src/core/intervals.test.ts`
- Create: `src/core/harmony.ts`, `src/core/harmony.test.ts`

**Interfaces:**
- Consumes: `CHORD_TEMPLATES`, `ChordTone` from `./chords`; `intervalFromDegree` from `./intervals`; `KeyMode`, `getKey` from `./keys`; `PitchClass`, `parseNote`, `pitchClassOf`, `preferredNoteName`, `spellOnLetter` from `./notes`.
- Produces (used by Tasks 2-4):

```ts
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';
export interface HarmonyChord {
  readonly name: string;                 // "G7" = spelled root + symbol
  readonly quality: string;              // template id, e.g. "7", or "maj7#11"
  readonly root: string;                 // spelled root, e.g. "G"
  readonly rootPitchClass: PitchClass;
  readonly tones: readonly ChordTone[];  // ordered by degree number: 1, 3, 5, 7, 9, 11
}
export interface DegreeInfo {
  readonly degree: number;               // 1..7
  readonly numeral: string;              // I ii iii IV V vi vii° | i ii° III iv v VI VII
  readonly note: string;                 // spelled, from the key
  readonly interval: string;             // from the tonic: J1 M2 M3 J4 J5 M6 M7 | J1 M2 m3 J4 J5 m6 m7
  readonly function: HarmonicFunction;
  readonly triad: HarmonyChord;
  readonly seventh: HarmonyChord;
}
export function buildChord(rootName: string, quality: string): HarmonyChord; // throws on unknown quality
export function getDegrees(position: number, mode: KeyMode): readonly DegreeInfo[]; // throws on invalid position
```

- [ ] **Step 1: Write the failing tests**

In `src/core/intervals.test.ts` append inside the existing `describe('intervalFromDegree', ...)` block (or as a new `it` at the end of the file if the block is closed):

```ts
it('names the sharp 11th as an augmented 11th', () => {
  expect(intervalFromDegree('#11')).toBe('aug11');
});
```

Create `src/core/harmony.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildChord, getDegrees } from './harmony';
import { CIRCLE_POSITIONS, KeyMode, getKey } from './keys';
import { parseNote } from './notes';

const MODES: readonly KeyMode[] = ['major', 'minor'];

const MAJOR_TRIADS = ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'];
const MAJOR_SEVENTHS = ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'];
const MINOR_TRIADS = ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'];
const MINOR_SEVENTHS = ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'];

describe('buildChord', () => {
  it('builds a dominant seventh on a spelled root', () => {
    const chord = buildChord('G', '7');
    expect(chord.name).toBe('G7');
    expect(chord.quality).toBe('7');
    expect(chord.root).toBe('G');
    expect(chord.rootPitchClass).toBe(parseNote('G'));
    expect(chord.tones.map((t) => t.note)).toEqual(['G', 'B', 'D', 'F']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', 'b7']);
    expect(chord.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'J5', 'm7']);
  });

  it('orders extensions by degree number (C9 lists the 9th last)', () => {
    const chord = buildChord('C', '9');
    expect(chord.tones.map((t) => t.note)).toEqual(['C', 'E', 'G', 'Bb', 'D']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', 'b7', '9']);
  });

  it('spells the sharp 11th on its own letter', () => {
    const chord = buildChord('F', 'maj7#11');
    expect(chord.name).toBe('Fmaj7#11');
    expect(chord.tones.map((t) => t.note)).toEqual(['F', 'A', 'C', 'E', 'B']);
    expect(chord.tones.map((t) => t.degree)).toEqual(['1', '3', '5', '7', '#11']);
    expect(chord.tones[4]?.interval).toBe('aug11');
  });

  it('uses aug and dis for altered tones', () => {
    const aug = buildChord('G', 'aug');
    expect(aug.tones.map((t) => t.note)).toEqual(['G', 'B', 'D#']);
    expect(aug.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'aug5']);
    const dim7 = buildChord('C#', 'dim7');
    expect(dim7.tones.map((t) => t.note)).toEqual(['C#', 'E', 'G', 'Bb']);
    expect(dim7.tones.map((t) => t.interval)).toEqual(['J1', 'm3', 'dis5', 'dis7']);
  });

  it('keeps the chord root first and spelled as given', () => {
    const chord = buildChord('E#', 'dim');
    expect(chord.tones[0]).toMatchObject({ note: 'E#', degree: '1', interval: 'J1' });
    expect(chord.tones.map((t) => t.note)).toEqual(['E#', 'G#', 'B']);
  });

  it('throws on an unknown quality', () => {
    expect(() => buildChord('C', 'nope')).toThrow(/Unknown chord quality/);
  });
});

describe('getDegrees: C major', () => {
  const degrees = getDegrees(0, 'major');
  it('lists numerals, notes, intervals and functions', () => {
    expect(degrees.map((d) => d.numeral)).toEqual(['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
    expect(degrees.map((d) => d.note)).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    expect(degrees.map((d) => d.interval)).toEqual(['J1', 'M2', 'M3', 'J4', 'J5', 'M6', 'M7']);
    expect(degrees.map((d) => d.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
  });
});

describe('getDegrees: A minor', () => {
  const degrees = getDegrees(0, 'minor');
  it('lists numerals, notes, intervals and functions', () => {
    expect(degrees.map((d) => d.numeral)).toEqual(['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']);
    expect(degrees.map((d) => d.note)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(degrees.map((d) => d.interval)).toEqual(['J1', 'M2', 'm3', 'J4', 'J5', 'm6', 'm7']);
    expect(degrees.map((d) => d.function)).toEqual([
      'tonic',
      'subdominant',
      'tonic',
      'subdominant',
      'dominant',
      'tonic',
      'dominant',
    ]);
  });
});

const NAMES: ReadonlyArray<
  readonly [string, number, KeyMode, readonly string[], readonly string[]]
> = [
  ['C major', 0, 'major', ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'], ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']],
  ['G major', 1, 'major', ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#dim'], ['Gmaj7', 'Am7', 'Bm7', 'Cmaj7', 'D7', 'Em7', 'F#m7b5']],
  ['F# major', 6, 'major', ['F#', 'G#m', 'A#m', 'B', 'C#', 'D#m', 'E#dim'], ['F#maj7', 'G#m7', 'A#m7', 'Bmaj7', 'C#7', 'D#m7', 'E#m7b5']],
  ['A minor', 0, 'minor', ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G'], ['Am7', 'Bm7b5', 'Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7']],
  ['D# minor', 6, 'minor', ['D#m', 'E#dim', 'F#', 'G#m', 'A#m', 'B', 'C#'], ['D#m7', 'E#m7b5', 'F#maj7', 'G#m7', 'A#m7', 'Bmaj7', 'C#7']],
];

describe('getDegrees: diatonic chord names', () => {
  it.each(NAMES)('%s', (_label, position, mode, triads, sevenths) => {
    const degrees = getDegrees(position, mode);
    expect(degrees.map((d) => d.triad.name)).toEqual(triads);
    expect(degrees.map((d) => d.seventh.name)).toEqual(sevenths);
  });
});

describe('getDegrees: all 24 keys', () => {
  it.each(CIRCLE_POSITIONS)('position %i follows the mode pattern and stacks thirds', (position) => {
    for (const mode of MODES) {
      const degrees = getDegrees(position, mode);
      const key = getKey(position, mode);
      expect(degrees).toHaveLength(7);
      expect(degrees.map((d) => d.triad.quality)).toEqual(
        mode === 'major' ? MAJOR_TRIADS : MINOR_TRIADS,
      );
      expect(degrees.map((d) => d.seventh.quality)).toEqual(
        mode === 'major' ? MAJOR_SEVENTHS : MINOR_SEVENTHS,
      );
      degrees.forEach((d, i) => {
        expect(d.degree).toBe(i + 1);
        expect(d.note).toBe(key.notes[i]);
        expect(d.triad.tones.map((t) => t.note)).toEqual(
          [0, 2, 4].map((offset) => key.notes[(i + offset) % 7]),
        );
        expect(d.seventh.tones.map((t) => t.note)).toEqual(
          [0, 2, 4, 6].map((offset) => key.notes[(i + offset) % 7]),
        );
        for (const chord of [d.triad, d.seventh]) {
          for (const tone of chord.tones) expect(parseNote(tone.note)).toBe(tone.pitchClass);
        }
      });
    }
  });

  it.each([-1, 12, 1.5])('throws on position %s', (position) => {
    expect(() => getDegrees(position, 'major')).toThrow();
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/intervals.test.ts src/core/harmony.test.ts`
Expected: FAIL: `intervalFromDegree('#11')` throws "Invalid degree label"; `./harmony` cannot be resolved.

- [ ] **Step 3: Implement**

In `src/core/intervals.ts` add one entry to `DEGREE_INTERVALS` (after `'9': 'M9',`):

```ts
  '#11': 'aug11',
```

Create `src/core/harmony.ts`:

```ts
import { CHORD_TEMPLATES, ChordTone } from './chords';
import { intervalFromDegree } from './intervals';
import { KeyMode, getKey } from './keys';
import { PitchClass, parseNote, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';

export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface HarmonyChord {
  /** Spelled root plus the quality symbol, e.g. "G7". */
  readonly name: string;
  readonly quality: string;
  readonly root: string;
  readonly rootPitchClass: PitchClass;
  /** Ordered by degree number: 1, 3, 5, 7, 9, 11. */
  readonly tones: readonly ChordTone[];
}

export interface DegreeInfo {
  readonly degree: number;
  readonly numeral: string;
  readonly note: string;
  /** Interval from the tonic, e.g. "M3" or "m3". */
  readonly interval: string;
  readonly function: HarmonicFunction;
  readonly triad: HarmonyChord;
  readonly seventh: HarmonyChord;
}

interface Quality {
  readonly symbol: string;
  readonly intervals: readonly number[];
  readonly degrees: readonly string[];
}

/**
 * Chord qualities usable here: every detector template, plus `maj7#11`, which lives only in this
 * module so chord detection stays unchanged.
 */
const QUALITIES: Readonly<Record<string, Quality>> = {
  ...Object.fromEntries(
    CHORD_TEMPLATES.map((t) => [
      t.id,
      { symbol: t.symbol, intervals: t.intervals, degrees: t.degrees },
    ]),
  ),
  'maj7#11': {
    symbol: 'maj7#11',
    intervals: [0, 4, 7, 11, 18],
    degrees: ['1', '3', '5', '7', '#11'],
  },
};

const degreeNumber = (degree: string): number => Number(degree.replace(/\D/g, ''));

/** Builds a chord on a spelled root; tones are spelled from the root and ordered by degree number. */
export function buildChord(rootName: string, quality: string): HarmonyChord {
  const spec = QUALITIES[quality];
  if (!spec) throw new Error(`Unknown chord quality: "${quality}"`);
  const rootPitchClass = parseNote(rootName);
  const tones = spec.intervals
    .map((semitones, i): ChordTone => {
      const degree = spec.degrees[i] as string;
      const pitchClass = pitchClassOf(rootPitchClass + semitones);
      return {
        note:
          spellOnLetter(rootName, degreeNumber(degree) - 1, pitchClass) ??
          preferredNoteName(pitchClass),
        pitchClass,
        degree,
        interval: intervalFromDegree(degree),
      };
    })
    .sort((a, b) => degreeNumber(a.degree) - degreeNumber(b.degree));
  return { name: rootName + spec.symbol, quality, root: rootName, rootPitchClass, tones };
}

const TRIAD_QUALITIES = ['maj', 'min', 'dim', 'aug'] as const;
const SEVENTH_QUALITIES = ['maj7', 'm7', '7', 'm7b5', 'dim7'] as const;

/** The quality whose intervals match the stacked notes exactly. */
function qualityOf(
  rootPc: PitchClass,
  pitchClasses: readonly PitchClass[],
  candidates: readonly string[],
): string {
  const observed = new Set(pitchClasses.map((pc) => pitchClassOf(pc - rootPc)));
  const found = candidates.find((id) => {
    const intervals = (QUALITIES[id] as Quality).intervals;
    return intervals.length === observed.size && intervals.every((i) => observed.has(i));
  });
  if (!found) throw new Error('No chord quality matches the stacked thirds');
  return found;
}

const MAJOR_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] as const;
const MINOR_NUMERALS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] as const;
const MAJOR_DEGREE_LABELS = ['1', '2', '3', '4', '5', '6', '7'] as const;
const MINOR_DEGREE_LABELS = ['1', '2', 'b3', '4', '5', 'b6', 'b7'] as const;
const FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic',
  'subdominant',
  'tonic',
  'subdominant',
  'dominant',
  'tonic',
  'dominant',
];

export function getDegrees(position: number, mode: KeyMode): readonly DegreeInfo[] {
  const key = getKey(position, mode); // throws on an invalid position
  const numerals = mode === 'major' ? MAJOR_NUMERALS : MINOR_NUMERALS;
  const labels = mode === 'major' ? MAJOR_DEGREE_LABELS : MINOR_DEGREE_LABELS;
  const pitchClasses = key.notes.map(parseNote);
  return key.notes.map((note, i): DegreeInfo => {
    const stack = (offsets: readonly number[]) =>
      offsets.map((offset) => pitchClasses[(i + offset) % 7] as PitchClass);
    const rootPc = pitchClasses[i] as PitchClass;
    return {
      degree: i + 1,
      numeral: numerals[i] as string,
      note,
      interval: intervalFromDegree(labels[i] as string),
      function: FUNCTIONS[i] as HarmonicFunction,
      triad: buildChord(note, qualityOf(rootPc, stack([0, 2, 4]), TRIAD_QUALITIES)),
      seventh: buildChord(note, qualityOf(rootPc, stack([0, 2, 4, 6]), SEVENTH_QUALITIES)),
    };
  });
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core/intervals.test.ts src/core/harmony.test.ts`, then `npx vitest run`, `npx tsc --noEmit`
Expected: PASS; tsc exit 0. If a chord name in the NAMES table fails, STOP and report the key and the actual names; do not edit the table.

- [ ] **Step 5: Commit**

```bash
git add src/core/intervals.ts src/core/intervals.test.ts src/core/harmony.ts src/core/harmony.test.ts
git commit -m "feat(core): add chord builder and diatonic degrees"
```

---

### Task 2: Ideas and explanations

**Files:**
- Modify: `src/core/harmony.ts`
- Modify: `src/core/harmony.test.ts`

**Interfaces:**
- Consumes: Task 1's `buildChord`, `getDegrees` internals, `HarmonyChord`.
- Produces (used by Task 4):

```ts
export interface Idea extends HarmonyChord {
  readonly id: string;
  readonly label: string;           // numeral of the idea, e.g. "V7", "#I°7", "iv"
  readonly why: string;
  readonly tendsTo: string | null;  // e.g. "I" or "ii, IV"; null = stable, stays home
}
// DegreeInfo gains:  readonly ideas: readonly Idea[];
export interface KeyExplanation {
  readonly dominant: string;
  readonly subdominant: string;
  readonly neighbours: string;
  readonly minorAddition: string | null;  // only for minor keys
}
export function explanationFor(mode: KeyMode): KeyExplanation;
```

- [ ] **Step 1: Write the failing tests**

In `src/core/harmony.test.ts` change the import to `import { buildChord, explanationFor, getDegrees } from './harmony';`, add `import { CHORD_TEMPLATES } from './chords';` at the top, and append:

```ts
const C_MAJOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['Imaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['I6', 'C6', ['C', 'E', 'G', 'A']],
  ['I7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['#I°7', 'C#dim7', ['C#', 'E', 'G', 'Bb']],
  ['ii7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['II7', 'D7', ['D', 'F#', 'A', 'C']],
  ['iii7', 'Em7', ['E', 'G', 'B', 'D']],
  ['III7', 'E7', ['E', 'G#', 'B', 'D']],
  ['IVmaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['IVmaj7#11', 'Fmaj7#11', ['F', 'A', 'C', 'E', 'B']],
  ['iv', 'Fm', ['F', 'Ab', 'C']],
  ['V7', 'G7', ['G', 'B', 'D', 'F']],
  ['Vsus4', 'Gsus4', ['G', 'C', 'D']],
  ['Vaug', 'Gaug', ['G', 'B', 'D#']],
  ['V9', 'G9', ['G', 'B', 'D', 'F', 'A']],
  ['vi7', 'Am7', ['A', 'C', 'E', 'G']],
  ['VI7', 'A7', ['A', 'C#', 'E', 'G']],
  ['viim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['vii°7', 'Bdim7', ['B', 'D', 'F', 'Ab']],
];

const A_MINOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['im7', 'Am7', ['A', 'C', 'E', 'G']],
  ['im6', 'Am6', ['A', 'C', 'E', 'F#']],
  ['iim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['IIImaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['III7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['ivm7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['IV7', 'D7', ['D', 'F#', 'A', 'C']],
  ['V7', 'E7', ['E', 'G#', 'B', 'D']],
  ['vm7', 'Em7', ['E', 'G', 'B', 'D']],
  ['VImaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['VII7', 'G7', ['G', 'B', 'D', 'F']],
  ['#vii°7', 'G#dim7', ['G#', 'B', 'D', 'F']],
];

const ideaRows = (position: number, mode: KeyMode) =>
  getDegrees(position, mode)
    .flatMap((d) => d.ideas)
    .map((idea) => [idea.label, idea.name, idea.tones.map((t) => t.note)]);

describe('ideas', () => {
  it('produces the expected chords for C major', () => {
    expect(ideaRows(0, 'major')).toEqual(C_MAJOR_IDEAS);
  });

  it('produces the expected chords for A minor', () => {
    expect(ideaRows(0, 'minor')).toEqual(A_MINOR_IDEAS);
  });

  it('has the planned number of ideas per degree', () => {
    expect(getDegrees(0, 'major').map((d) => d.ideas.length)).toEqual([4, 2, 2, 3, 4, 2, 2]);
    expect(getDegrees(0, 'minor').map((d) => d.ideas.length)).toEqual([2, 1, 2, 2, 2, 1, 2]);
  });

  it('gives every idea a reason, and a unique id', () => {
    const ids = new Set<string>();
    for (const mode of MODES) {
      for (const d of getDegrees(0, mode)) {
        for (const idea of d.ideas) {
          expect(idea.why.length).toBeGreaterThan(20);
          expect(ids.has(idea.id)).toBe(false);
          ids.add(idea.id);
        }
      }
    }
  });

  it('keeps the planned "tends to" for the dominant ideas', () => {
    const v = getDegrees(0, 'major')[4]?.ideas;
    expect(v?.map((i) => i.tendsTo)).toEqual(['I', 'V', 'I', 'I']);
    expect(getDegrees(0, 'major')[0]?.ideas.map((i) => i.tendsTo)).toEqual([null, null, 'IV', 'ii']);
  });

  it.each(CIRCLE_POSITIONS)('position %i: every idea is spelled consistently', (position) => {
    for (const mode of MODES) {
      for (const d of getDegrees(position, mode)) {
        for (const idea of d.ideas) {
          expect(idea.tones.length).toBeGreaterThanOrEqual(3);
          expect(idea.tones[0]).toMatchObject({ note: idea.root, degree: '1', interval: 'J1' });
          expect(idea.name.startsWith(idea.root)).toBe(true);
          expect(new Set(idea.tones.map((t) => t.pitchClass)).size).toBe(idea.tones.length);
          for (const tone of idea.tones) expect(parseNote(tone.note)).toBe(tone.pitchClass);
        }
      }
    }
  });

  it('falls back to a plain root when a raised root would need a double sharp', () => {
    const fSharpMajor = getDegrees(6, 'major')[0]?.ideas.find((i) => i.label === '#I°7');
    expect(fSharpMajor?.name).toBe('Gdim7');
    const dSharpMinor = getDegrees(6, 'minor')[6]?.ideas.find((i) => i.label === '#vii°7');
    expect(dSharpMinor?.name).toBe('Ddim7');
  });

  it('leaves chord detection untouched', () => {
    expect(CHORD_TEMPLATES).toHaveLength(16);
    expect(CHORD_TEMPLATES.map((t) => t.id)).not.toContain('maj7#11');
  });
});

describe('explanationFor', () => {
  it('explains the dominant, the subdominant and the neighbours', () => {
    const major = explanationFor('major');
    expect(major.dominant).toContain('leading tone');
    expect(major.subdominant).toContain('plagal');
    expect(major.neighbours).toContain('six of the seven notes');
    expect(major.minorAddition).toBeNull();
  });

  it('adds the minor-key note only for minor keys', () => {
    expect(explanationFor('minor').minorAddition).toContain('natural minor');
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/harmony.test.ts`
Expected: FAIL: `explanationFor` is not exported; `d.ideas` is undefined.

- [ ] **Step 3: Implement in `src/core/harmony.ts`**

Add `Idea` and the `ideas` field to `DegreeInfo`:

```ts
export interface Idea extends HarmonyChord {
  readonly id: string;
  /** Numeral of the idea, e.g. "V7", "#I°7", "iv". */
  readonly label: string;
  readonly why: string;
  /** Where the chord tends to go, e.g. "I" or "ii, IV"; null means stable (stays home). */
  readonly tendsTo: string | null;
}
```
and in `DegreeInfo` add `readonly ideas: readonly Idea[];` after `seventh`.

Add the data and builder (below `FUNCTIONS`, above `getDegrees`):

```ts
interface IdeaSpec {
  readonly id: string;
  readonly degree: number;
  /** Chromatic shift of the degree's note: -1 flat, 0 none, +1 sharp. */
  readonly rootShift: -1 | 0 | 1;
  readonly quality: string;
  readonly label: string;
  readonly why: string;
  readonly tendsTo: string | null;
}

const MAJOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'major-1-maj7', degree: 1, rootShift: 0, quality: 'maj7', label: 'Imaj7', why: 'Adds the leading tone on top of the tonic triad: a calm, stable, jazzy home chord.', tendsTo: null },
  { id: 'major-1-6', degree: 1, rootShift: 0, quality: '6', label: 'I6', why: 'Adds the 6th: a sweet, resolved closing sound.', tendsTo: null },
  { id: 'major-1-7', degree: 1, rootShift: 0, quality: '7', label: 'I7', why: 'A flat 7th turns the tonic into the dominant of IV: bluesy colour that pulls toward IV.', tendsTo: 'IV' },
  { id: 'major-1-passing-dim7', degree: 1, rootShift: 1, quality: 'dim7', label: '#I°7', why: 'Passing diminished chord between I and ii: its notes move by step into ii.', tendsTo: 'ii' },
  { id: 'major-2-m7', degree: 2, rootShift: 0, quality: 'm7', label: 'ii7', why: 'The usual subdominant colour; ii7 -> V7 -> I is one of the most common progressions in tonal music.', tendsTo: 'V' },
  { id: 'major-2-7', degree: 2, rootShift: 0, quality: '7', label: 'II7', why: 'Secondary dominant (the V of V): its major third is a chromatic note that pulls up to the root of V.', tendsTo: 'V' },
  { id: 'major-3-m7', degree: 3, rootShift: 0, quality: 'm7', label: 'iii7', why: 'Tonic-like but softer than I; shares notes with I and V.', tendsTo: 'vi, IV' },
  { id: 'major-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Secondary dominant (the V of vi): its major third is a chromatic note that pulls up to the root of vi.', tendsTo: 'vi' },
  { id: 'major-4-maj7', degree: 4, rootShift: 0, quality: 'maj7', label: 'IVmaj7', why: 'Softer than a plain IV; moves away from home.', tendsTo: 'V, I' },
  { id: 'major-4-maj7-s11', degree: 4, rootShift: 0, quality: 'maj7#11', label: 'IVmaj7#11', why: 'The 11th of IV appears as #11 and is a note of the key, so it fits without clashing; a natural 11th would clash with the major third.', tendsTo: 'V, I' },
  { id: 'major-4-minor', degree: 4, rootShift: 0, quality: 'min', label: 'iv', why: 'Borrowed from the parallel minor: the flat 6th adds a bittersweet colour.', tendsTo: 'I' },
  { id: 'major-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'The major 3rd and the flat 7th form a tritone that wants to resolve (the 3rd up to the tonic, the 7th down to the 3rd of I): the strongest pull to I.', tendsTo: 'I' },
  { id: 'major-5-sus4', degree: 5, rootShift: 0, quality: 'sus4', label: 'Vsus4', why: 'Suspends the 3rd with the 4th; keeps tension, then resolves to the plain V.', tendsTo: 'V' },
  { id: 'major-5-aug', degree: 5, rootShift: 0, quality: 'aug', label: 'Vaug', why: 'Raises the 5th a semitone, and it rises to the 3rd of I: a tense, slightly mysterious dominant.', tendsTo: 'I' },
  { id: 'major-5-9', degree: 5, rootShift: 0, quality: '9', label: 'V9', why: 'Adds the 9th for a fuller, jazzier dominant.', tendsTo: 'I' },
  { id: 'major-6-m7', degree: 6, rootShift: 0, quality: 'm7', label: 'vi7', why: 'The relative minor chord: a softer, sadder tonic substitute.', tendsTo: 'ii, IV' },
  { id: 'major-6-7', degree: 6, rootShift: 0, quality: '7', label: 'VI7', why: 'Secondary dominant (the V of ii): its major third is a chromatic note that pulls up to the root of ii.', tendsTo: 'ii' },
  { id: 'major-7-m7b5', degree: 7, rootShift: 0, quality: 'm7b5', label: 'viim7b5', why: 'Half-diminished: contains the leading tone and the tritone, so it acts like a dominant.', tendsTo: 'I, iii' },
  { id: 'major-7-dim7', degree: 7, rootShift: 0, quality: 'dim7', label: 'vii°7', why: 'Fully diminished seventh (one note is borrowed from the parallel minor): the dominant in disguise, a V7b9 without its root.', tendsTo: 'I' },
];

const MINOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'minor-1-m7', degree: 1, rootShift: 0, quality: 'm7', label: 'im7', why: 'The standard minor home chord with a soft colour.', tendsTo: null },
  { id: 'minor-1-m6', degree: 1, rootShift: 0, quality: 'm6', label: 'im6', why: 'Uses the natural 6th instead of the flat 6th: a Dorian-flavoured minor tonic.', tendsTo: null },
  { id: 'minor-2-m7b5', degree: 2, rootShift: 0, quality: 'm7b5', label: 'iim7b5', why: 'The classic minor pre-dominant: ii half-diminished -> V7 -> i.', tendsTo: 'V' },
  { id: 'minor-3-maj7', degree: 3, rootShift: 0, quality: 'maj7', label: 'IIImaj7', why: 'The relative major: a brighter section inside the minor key.', tendsTo: 'VI, VII' },
  { id: 'minor-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Secondary dominant (the V of VI): its flat 7th pulls down to the 3rd of VI.', tendsTo: 'VI' },
  { id: 'minor-4-m7', degree: 4, rootShift: 0, quality: 'm7', label: 'ivm7', why: 'Subdominant colour; moves away from i and returns, or leads to V.', tendsTo: 'V, i' },
  { id: 'minor-4-7', degree: 4, rootShift: 0, quality: '7', label: 'IV7', why: 'A major IV with a flat 7th, borrowed from the Dorian mode (which has the natural 6th).', tendsTo: 'i' },
  { id: 'minor-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'Raises the 7th a semitone (harmonic minor): the new leading tone pulls up to the tonic.', tendsTo: 'i' },
  { id: 'minor-5-m7', degree: 5, rootShift: 0, quality: 'm7', label: 'vm7', why: 'The natural-minor v: softer, with less pull to i because it has no leading tone.', tendsTo: 'i' },
  { id: 'minor-6-maj7', degree: 6, rootShift: 0, quality: 'maj7', label: 'VImaj7', why: 'A warm major chord inside the minor key.', tendsTo: 'V, VII' },
  { id: 'minor-7-7', degree: 7, rootShift: 0, quality: '7', label: 'VII7', why: 'The subtonic dominant: diatonic to the key, softer than V; leads to III or back to i.', tendsTo: 'III, i' },
  { id: 'minor-7-leading-dim7', degree: 7, rootShift: 1, quality: 'dim7', label: '#vii°7', why: 'Leading-tone diminished seventh: contains the raised 7th, with a strong pull to i.', tendsTo: 'i' },
];

/** Moves a spelled note by one semitone without a double accidental; falls back to a plain name. */
function shiftName(name: string, shift: -1 | 0 | 1): string {
  if (shift === 0) return name;
  if (shift === 1) {
    if (name.endsWith('b')) return name.slice(0, -1);
    if (!name.endsWith('#')) return `${name}#`;
  } else {
    if (name.endsWith('#')) return name.slice(0, -1);
    if (!name.endsWith('b')) return `${name}b`;
  }
  return preferredNoteName(parseNote(name) + shift);
}

function ideasFor(mode: KeyMode, degree: number, note: string): readonly Idea[] {
  return (mode === 'major' ? MAJOR_IDEAS : MINOR_IDEAS)
    .filter((spec) => spec.degree === degree)
    .map((spec) => ({
      ...buildChord(shiftName(note, spec.rootShift), spec.quality),
      id: spec.id,
      label: spec.label,
      why: spec.why,
      tendsTo: spec.tendsTo,
    }));
}
```

In `getDegrees`, add `ideas: ideasFor(mode, i + 1, note),` to the returned object after `seventh`.

Append the explanations at the end of the file:

```ts
export interface KeyExplanation {
  readonly dominant: string;
  readonly subdominant: string;
  readonly neighbours: string;
  /** Extra note shown only for minor keys. */
  readonly minorAddition: string | null;
}

const EXPLANATION: Omit<KeyExplanation, 'minorAddition'> = {
  dominant:
    'Creates tension. It contains the leading tone (the 7th of the key) and, as V7, a tritone; both want to resolve to I. V -> I is usually the strongest, most final movement.',
  subdominant:
    "Moves away from home gently, without the urgency of V. IV -> I (the plagal, or 'amen', cadence) feels like a soft return; IV -> V builds toward the dominant.",
  neighbours:
    'Each neighbour on the circle shares six of the seven notes with the key and changes only one. V raises the 4th a semitone; IV lowers the 7th. That is why moving to them sounds natural, and why so many songs live on I, IV and V.',
};

const MINOR_ADDITION =
  'In natural minor the v chord is minor and has no leading tone, so its pull to i is weak (the same goes for VII). Raising the 7th to make a major V or V7 restores the strong resolution.';

export function explanationFor(mode: KeyMode): KeyExplanation {
  return { ...EXPLANATION, minorAddition: mode === 'minor' ? MINOR_ADDITION : null };
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core/harmony.test.ts`, then `npx vitest run`, `npx tsc --noEmit`
Expected: PASS; tsc exit 0. If an expected idea row fails, STOP and report the label, the expected and the actual notes; do not edit the expectation.

- [ ] **Step 5: Commit**

```bash
git add src/core/harmony.ts src/core/harmony.test.ts
git commit -m "feat(core): add chord ideas and IV/V explanations"
```

---

### Task 3: ToneList and chord highlights

**Files:**
- Create: `src/ui/ToneList.tsx`, `src/ui/ToneList.test.tsx`
- Modify: `src/ui/ChordPanel.tsx`
- Modify: `src/ui/highlights.ts`, `src/ui/highlights.test.ts`

**Interfaces:**
- Consumes: `ChordTone` from `../core/chords`; `positions` from `../core/fretboard`; `DisplayMode`, `HighlightedPosition`, `HighlightRole` already in `highlights.ts`.
- Produces (used by Task 4):

```ts
// ToneList.tsx
export interface ToneListProps { name: string; tones: readonly ChordTone[] }
export function ToneList(props: ToneListProps): JSX.Element;   // <ul class="chord-tones" aria-label="Tones of {name}">
// highlights.ts
export function computeChordHighlights(tones: readonly ChordTone[], mode: DisplayMode, fretCount: 12 | 24): HighlightedPosition[];
```

- [ ] **Step 1: Write the failing tests**

`src/ui/ToneList.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { buildChord } from '../core/harmony';
import { ToneList } from './ToneList';

afterEach(cleanup);

describe('ToneList', () => {
  it('renders one row per tone with note, degree and interval', () => {
    const chord = buildChord('G', 'aug');
    const { container, getByLabelText } = render(<ToneList name={chord.name} tones={chord.tones} />);
    expect(getByLabelText('Tones of Gaug')).toBeTruthy();
    const rows = [...container.querySelectorAll('.chord-tone')];
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.querySelector('.tone-note')?.textContent)).toEqual(['G', 'B', 'D#']);
    expect(rows.map((r) => r.querySelector('.tone-degree')?.textContent)).toEqual(['1', '3', '#5']);
    expect(rows.map((r) => r.querySelector('.tone-interval')?.textContent)).toEqual([
      'J1',
      'M3',
      'aug5',
    ]);
  });
});
```

In `src/ui/highlights.test.ts` add `import { buildChord } from '../core/harmony';` and `noteAt` from `../core/fretboard` (add to existing imports if present), make sure `computeChordHighlights` is imported from `./highlights`, then append:

```ts
describe('computeChordHighlights', () => {
  const gAug = buildChord('G', 'aug').tones;

  it('marks every position of each tone and only the root carries the root role', () => {
    const dots = computeChordHighlights(gAug, 'names', 12);
    expect(new Set(dots.map((d) => d.label))).toEqual(new Set(['G', 'B', 'D#']));
    const roots = dots.filter((d) => d.role === 'root');
    expect(roots.length).toBeGreaterThan(0);
    expect(roots.every((d) => d.label === 'G')).toBe(true);
  });

  it('labels by degree and by interval relative to the chord root', () => {
    expect(new Set(computeChordHighlights(gAug, 'degrees', 12).map((d) => d.label))).toEqual(
      new Set(['1', '3', '#5']),
    );
    expect(new Set(computeChordHighlights(gAug, 'intervals', 12).map((d) => d.label))).toEqual(
      new Set(['J1', 'M3', 'aug5']),
    );
  });

  it('puts each dot on a position of its own pitch class', () => {
    const pitchClassOfLabel = new Map(gAug.map((t) => [t.note, t.pitchClass] as const));
    for (const dot of computeChordHighlights(gAug, 'names', 24)) {
      expect(noteAt(dot.string, dot.fret).pitchClass).toBe(pitchClassOfLabel.get(dot.label));
    }
  });

  it('respects the fret count', () => {
    const twelve = computeChordHighlights(gAug, 'names', 12);
    const twentyFour = computeChordHighlights(gAug, 'names', 24);
    expect(twentyFour.length).toBeGreaterThan(twelve.length);
    expect(twelve.every((d) => d.fret <= 12)).toBe(true);
  });
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/ToneList.test.tsx src/ui/highlights.test.ts`
Expected: FAIL: cannot resolve `./ToneList`; `computeChordHighlights` is not exported.

- [ ] **Step 3: Implement**

`src/ui/ToneList.tsx`:

```tsx
import { ChordTone } from '../core/chords';

export interface ToneListProps {
  name: string;
  tones: readonly ChordTone[];
}

export function ToneList({ name, tones }: ToneListProps) {
  return (
    <ul className="chord-tones" aria-label={`Tones of ${name}`}>
      {tones.map((tone) => (
        <li key={tone.pitchClass} className="chord-tone">
          <span className="tone-note">{tone.note}</span>
          <span className="tone-degree">{tone.degree}</span>
          <span className="tone-interval">{tone.interval}</span>
        </li>
      ))}
    </ul>
  );
}
```

In `src/ui/ChordPanel.tsx`: add `import { ToneList } from './ToneList';`, delete the local `Tones` function, and replace its two usages:

```tsx
          <ToneList name={best.name} tones={best.tones} />
```
```tsx
              <ToneList name={alt.name} tones={alt.tones} />
```

In `src/ui/highlights.ts` add `import { ChordTone } from '../core/chords';` and append:

```ts
/** Every position of each chord tone; the chord root (degree 1) distinguished. Degree and interval labels are relative to the chord root. */
export function computeChordHighlights(
  tones: readonly ChordTone[],
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const result: HighlightedPosition[] = [];
  for (const tone of tones) {
    const label = mode === 'names' ? tone.note : mode === 'degrees' ? tone.degree : tone.interval;
    const role: HighlightRole = tone.degree === '1' ? 'root' : 'other';
    for (const { string, fret } of positions(tone.pitchClass, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/ToneList.test.tsx src/ui/highlights.test.ts src/ui/ChordPanel.test.tsx`, then `npx vitest run`, `npx tsc --noEmit`
Expected: PASS (the existing ChordPanel tests prove the refactor kept its behavior); tsc exit 0.

- [ ] **Step 5: Commit**

```bash
git add src/ui/ToneList.tsx src/ui/ToneList.test.tsx src/ui/ChordPanel.tsx src/ui/highlights.ts src/ui/highlights.test.ts
git commit -m "feat(ui): share ToneList and add chord highlights"
```

---

### Task 4: KeyExplorer harmony section, styles and integration

**Files:**
- Rewrite: `src/ui/KeyExplorer.tsx`
- Modify: `src/ui/KeyExplorer.test.tsx`, `src/app/App.test.tsx`, `src/app/styles.css`

**Interfaces:**
- Consumes: `DegreeInfo`, `HarmonyChord`, `explanationFor`, `getDegrees` (Tasks 1-2); `computeChordHighlights`, `computeHighlights` (Task 3); `ToneList`; existing `CircleOfFifths`, `Fretboard`, `getKey`, `getScale`, `signatureDetail`.
- Produces: the extended `KeyExplorer` (same props as before: `selection`, `onSelect`, `labelMode`, `fretCount`).

Markup contract used by the tests: degree table `.degree-table` with 7 `tbody tr`; per row a button `aria-label="Degree {numeral}"`, a triad button `aria-label="{numeral} triad {name}"`, a seventh button `aria-label="{numeral} seventh {name}"`; `.degree-ideas` with `.idea-name`, `.idea-why`, `.idea-tends`; idea button accessible name `{label} {name}` (for example "Vaug Gaug"); `.chord-detail` with `.detail-name`, a `ToneList`, and a "Back to the key" button; `.key-explain` with `.explain-dominant`, `.explain-subdominant`, `.explain-neighbours`, `.explain-minor` (minor keys only).

- [ ] **Step 1: Write the failing tests**

Append to `src/ui/KeyExplorer.test.tsx` (it already imports `cleanup`, `render`, `afterEach`, `describe`, `expect`, `it`, `KeyExplorer`, and defines the helpers `text` and `dotLabels`). Change its first import line to `import { cleanup, fireEvent, render } from '@testing-library/react';`, then append:

```tsx
const C_MAJOR = { position: 0, mode: 'major' } as const;
const A_MINOR = { position: 0, mode: 'minor' } as const;

const renderExplorer = (
  selection: { position: number; mode: 'major' | 'minor' } = C_MAJOR,
  labelMode: 'names' | 'degrees' | 'intervals' = 'names',
) =>
  render(
    <KeyExplorer selection={selection} onSelect={() => {}} labelMode={labelMode} fretCount={12} />,
  );

describe('KeyExplorer harmony', () => {
  it('lists the seven degrees of C major with their chords', () => {
    const { container, getByLabelText } = renderExplorer();
    expect(container.querySelectorAll('.degree-table tbody tr')).toHaveLength(7);
    expect(getByLabelText('V triad G')).toBeTruthy();
    expect(getByLabelText('V seventh G7')).toBeTruthy();
    expect(getByLabelText('vii° triad Bdim')).toBeTruthy();
    expect(getByLabelText('vii° seventh Bm7b5')).toBeTruthy();
    const intervals = [...container.querySelectorAll('.degree-interval')].map((c) => c.textContent);
    expect(intervals).toEqual(['J1', 'M2', 'M3', 'J4', 'J5', 'M6', 'M7']);
  });

  it('lists the degrees of A minor', () => {
    const { getByLabelText, container } = renderExplorer(A_MINOR);
    expect(getByLabelText('Degree ii°')).toBeTruthy();
    expect(getByLabelText('VII seventh G7')).toBeTruthy();
    const intervals = [...container.querySelectorAll('.degree-interval')].map((c) => c.textContent);
    expect(intervals).toEqual(['J1', 'M2', 'm3', 'J4', 'J5', 'm6', 'm7']);
  });

  it('shows the ideas of a degree with their reasons', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Degree V'));
    const names = [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    expect(names).toEqual(['G7', 'Gsus4', 'Gaug', 'G9']);
    expect(container.querySelectorAll('.idea-why')).toHaveLength(4);
    expect(container.querySelector('.idea-tends')?.textContent).toBe('Tends to: I');
  });

  it('says that a stable idea stays home', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Degree I'));
    expect(container.querySelector('.idea-tends')?.textContent).toBe('Tends to: stable, stays home');
  });

  it('draws a chosen idea on the fretboard with only its root distinct', () => {
    const { container, getByLabelText, getByRole } = renderExplorer();
    fireEvent.click(getByLabelText('Degree V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['G']));
    expect(text(container, '.detail-name')).toBe('Gaug');
    const notes = [...container.querySelectorAll('.chord-detail .tone-note')].map((n) => n.textContent);
    expect(notes).toEqual(['G', 'B', 'D#']);
  });

  it('draws a diatonic triad and seventh chord', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('V seventh G7'));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D', 'F']));
    fireEvent.click(getByLabelText('ii triad Dm'));
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'A']));
  });

  it('labels chord tones relative to the chord root in degrees and intervals', () => {
    const degrees = renderExplorer(C_MAJOR, 'degrees');
    fireEvent.click(degrees.getByLabelText('V seventh G7'));
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5', 'b7']));
    cleanup();
    const intervals = renderExplorer(C_MAJOR, 'intervals');
    fireEvent.click(intervals.getByLabelText('V seventh G7'));
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5', 'm7']));
  });

  it('goes back to the seven notes of the key', () => {
    const { container, getByLabelText, getByRole } = renderExplorer();
    fireEvent.click(getByLabelText('V triad G'));
    expect(dotLabels(container)).toEqual(new Set(['G', 'B', 'D']));
    fireEvent.click(getByRole('button', { name: 'Back to the key' }));
    expect(dotLabels(container)).toEqual(new Set(['C', 'D', 'E', 'F', 'G', 'A', 'B']));
    expect(container.querySelector('.chord-detail')).toBeNull();
  });

  it('clears the chosen chord when the key changes', () => {
    const view = renderExplorer();
    fireEvent.click(view.getByLabelText('V triad G'));
    expect(view.container.querySelector('.chord-detail')).not.toBeNull();
    view.rerender(
      <KeyExplorer
        selection={{ position: 1, mode: 'major' }}
        onSelect={() => {}}
        labelMode="names"
        fretCount={12}
      />,
    );
    expect(view.container.querySelector('.chord-detail')).toBeNull();
    expect(dotLabels(view.container)).toEqual(new Set(['G', 'A', 'B', 'C', 'D', 'E', 'F#']));
  });

  it('explains the dominant, the subdominant and the neighbours; the minor note only in minor', () => {
    const major = renderExplorer();
    expect(text(major.container, '.explain-dominant')).toContain('leading tone');
    expect(text(major.container, '.explain-subdominant')).toContain('plagal');
    expect(text(major.container, '.explain-neighbours')).toContain('six of the seven notes');
    expect(major.container.querySelector('.explain-minor')).toBeNull();
    cleanup();
    const minor = renderExplorer(A_MINOR);
    expect(text(minor.container, '.explain-minor')).toContain('natural minor');
  });

  it('spells the hard keys correctly in the table', () => {
    const { getByLabelText } = renderExplorer({ position: 6, mode: 'major' });
    expect(getByLabelText('vii° triad E#dim')).toBeTruthy();
  });
});
```

Append inside the `describe('App', ...)` block of `src/app/App.test.tsx`:

```tsx
  it('draws an idea of the key from the Key explorer tab', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Key explorer' }));
    fireEvent.click(getByLabelText('Degree V'));
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    const labels = new Set(
      [...container.querySelectorAll('.note-dot text')].map((t) => t.textContent),
    );
    expect(labels).toEqual(new Set(['G', 'B', 'D#']));
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/KeyExplorer.test.tsx src/app/App.test.tsx`
Expected: FAIL: the new tests cannot find the degree table or buttons; the earlier tests still pass.

- [ ] **Step 3: Implement `src/ui/KeyExplorer.tsx`** (replaces the file)

```tsx
import { useMemo, useState } from 'react';
import { DegreeInfo, HarmonyChord, explanationFor, getDegrees } from '../core/harmony';
import { KeyRef, getKey } from '../core/keys';
import { getScale } from '../core/scales';
import { CircleOfFifths, CircleSelection } from './CircleOfFifths';
import { Fretboard } from './Fretboard';
import { DisplayMode, computeChordHighlights, computeHighlights } from './highlights';
import { signatureDetail } from './keyText';
import { ToneList } from './ToneList';

export interface KeyExplorerProps {
  selection: CircleSelection;
  onSelect: (selection: CircleSelection) => void;
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

type ChordChoice = { kind: 'triad' } | { kind: 'seventh' } | { kind: 'idea'; id: string };

interface Choice {
  /** The key this choice belongs to; a choice for another key is ignored. */
  keyId: string;
  degree: number;
  chord: ChordChoice | null;
}

const keyLabel = (ref: KeyRef) => `${ref.tonic} ${ref.mode}`;

function chosenChord(degree: DegreeInfo | undefined, chord: ChordChoice | null): HarmonyChord | null {
  if (!degree || !chord) return null;
  if (chord.kind === 'triad') return degree.triad;
  if (chord.kind === 'seventh') return degree.seventh;
  return degree.ideas.find((idea) => idea.id === chord.id) ?? null;
}

export function KeyExplorer({ selection, onSelect, labelMode, fretCount }: KeyExplorerProps) {
  const key = getKey(selection.position, selection.mode);
  const keyId = `${selection.mode}-${selection.position}`;
  const [choice, setChoice] = useState<Choice | null>(null);
  const active = choice !== null && choice.keyId === keyId ? choice : null;

  const degrees = useMemo(
    () => getDegrees(selection.position, selection.mode),
    [selection.position, selection.mode],
  );
  const activeDegree = active ? degrees.find((d) => d.degree === active.degree) : undefined;
  const chord = chosenChord(activeDegree, active?.chord ?? null);
  const explanation = explanationFor(selection.mode);

  // A string tonic fixes the spelling (D# minor stays D# minor).
  const keyHighlights = useMemo(
    () =>
      computeHighlights(
        key.tonic,
        getScale(selection.mode === 'major' ? 'major' : 'natural-minor'),
        labelMode,
        fretCount,
      ),
    [key.tonic, selection.mode, labelMode, fretCount],
  );
  const highlights = chord ? computeChordHighlights(chord.tones, labelMode, fretCount) : keyHighlights;

  const choose = (degree: number, chordChoice: ChordChoice | null) =>
    setChoice({ keyId, degree, chord: chordChoice });
  const isChosen = (degree: number, kind: 'triad' | 'seventh') =>
    active?.degree === degree && active.chord?.kind === kind;

  return (
    <div className="key-explorer">
      <div className="key-layout">
        <CircleOfFifths selected={selection} onSelect={onSelect} />
        <section className="key-info" aria-label="Key information">
          <h2 className="key-name">{key.name}</h2>
          {key.alternateName && (
            <p className="key-also">
              Also written as {key.alternateName} {selection.mode}
            </p>
          )}
          <dl>
            <dt>Signature</dt>
            <dd className="key-signature">{signatureDetail(key.signature)}</dd>
            <dt>Notes</dt>
            <dd className="key-notes">{key.notes.join(' ')}</dd>
            <dt>Relative</dt>
            <dd className="key-relative">{keyLabel(key.relative)}</dd>
            <dt>IV (subdominant)</dt>
            <dd className="key-subdominant">{keyLabel(key.subdominant)}</dd>
            <dt>V (dominant)</dt>
            <dd className="key-dominant">{keyLabel(key.dominant)}</dd>
          </dl>
        </section>
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} />

      <section className="key-harmony" aria-label="Harmony of the key">
        <h3>Degrees</h3>
        <table className="degree-table">
          <thead>
            <tr>
              <th scope="col">Degree</th>
              <th scope="col">Note</th>
              <th scope="col">Interval</th>
              <th scope="col">Function</th>
              <th scope="col">Triad</th>
              <th scope="col">Seventh</th>
            </tr>
          </thead>
          <tbody>
            {degrees.map((d) => (
              <tr key={d.degree} className={active?.degree === d.degree ? 'active' : undefined}>
                <th scope="row">
                  <button
                    type="button"
                    aria-pressed={active?.degree === d.degree && active.chord === null}
                    aria-label={`Degree ${d.numeral}`}
                    onClick={() => choose(d.degree, null)}
                  >
                    {d.numeral}
                  </button>
                </th>
                <td className="degree-note">{d.note}</td>
                <td className="degree-interval">{d.interval}</td>
                <td className="degree-function">{d.function}</td>
                <td>
                  <button
                    type="button"
                    aria-pressed={isChosen(d.degree, 'triad')}
                    aria-label={`${d.numeral} triad ${d.triad.name}`}
                    onClick={() => choose(d.degree, { kind: 'triad' })}
                  >
                    {d.triad.name}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    aria-pressed={isChosen(d.degree, 'seventh')}
                    aria-label={`${d.numeral} seventh ${d.seventh.name}`}
                    onClick={() => choose(d.degree, { kind: 'seventh' })}
                  >
                    {d.seventh.name}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {activeDegree && (
          <div className="degree-ideas">
            <h3>Ideas on {activeDegree.numeral}</h3>
            <ul>
              {activeDegree.ideas.map((idea) => (
                <li key={idea.id} className="idea">
                  <button
                    type="button"
                    aria-pressed={active?.chord?.kind === 'idea' && active.chord.id === idea.id}
                    onClick={() => choose(activeDegree.degree, { kind: 'idea', id: idea.id })}
                  >
                    <span className="idea-label">{idea.label}</span>{' '}
                    <span className="idea-name">{idea.name}</span>
                  </button>
                  <p className="idea-why">{idea.why}</p>
                  <p className="idea-tends">Tends to: {idea.tendsTo ?? 'stable, stays home'}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {chord && (
          <section className="chord-detail" aria-label="Chord detail">
            <p className="detail-name">{chord.name}</p>
            <ToneList name={chord.name} tones={chord.tones} />
            <button
              type="button"
              onClick={() => active && choose(active.degree, null)}
            >
              Back to the key
            </button>
          </section>
        )}
      </section>

      <section className="key-explain" aria-label="What are IV and V for?">
        <h3>What are IV and V for?</h3>
        <p className="explain-dominant">
          <strong>Dominant (V).</strong> {explanation.dominant}
        </p>
        <p className="explain-subdominant">
          <strong>Subdominant (IV).</strong> {explanation.subdominant}
        </p>
        <p className="explain-neighbours">
          <strong>Why the neighbours are close.</strong> {explanation.neighbours}
        </p>
        {explanation.minorAddition && <p className="explain-minor">{explanation.minorAddition}</p>}
      </section>
    </div>
  );
}
```

Append to `src/app/styles.css`:

```css
.key-harmony, .key-explain { margin-top: 16px; padding: 16px; background: var(--panel); border-radius: 8px; }
.key-harmony h3, .key-explain h3 { margin: 0 0 8px; font-size: 1.1rem; }
.degree-table { width: 100%; border-collapse: collapse; }
.degree-table th, .degree-table td { padding: 6px 10px; text-align: left; border-bottom: 1px solid var(--line); }
.degree-table thead th { color: var(--muted); font-weight: 400; font-size: 0.85rem; }
.degree-table tr.active { background: rgba(76, 194, 255, 0.08); }
.degree-table button, .idea > button, .chord-detail button {
  background: var(--bg); color: var(--text); border: 1px solid var(--line);
  border-radius: 6px; padding: 4px 10px; font: inherit; cursor: pointer;
}
.degree-table button[aria-pressed='true'], .idea > button[aria-pressed='true'] {
  border-color: var(--root); color: var(--root);
}
.degree-ideas { margin-top: 16px; }
.degree-ideas ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 12px; }
.idea-label { color: var(--muted); }
.idea-name { font-weight: 700; }
.idea-why, .idea-tends { margin: 4px 0 0; }
.idea-tends { color: var(--muted); }
.chord-detail { margin-top: 16px; }
.detail-name { margin: 0 0 8px; font-size: 1.6rem; font-weight: 700; }
.key-explain p { margin: 0 0 8px; }
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/KeyExplorer.test.tsx src/app/App.test.tsx`, then `npx vitest run`, `npx tsc --noEmit`, `npm run build`
Expected: PASS everywhere (including all earlier KeyExplorer and App tests); tsc exit 0; build ok. If a markup assertion fails, STOP and report the assertion and actual DOM; do not weaken it.

- [ ] **Step 5: Commit**

```bash
git add src/ui/KeyExplorer.tsx src/ui/KeyExplorer.test.tsx src/app/App.test.tsx src/app/styles.css
git commit -m "feat(ui): add harmony section to the key explorer"
```

---

### Task 5: Verification and review (controller)

- [ ] **Step 1:** Run `npx vitest run`, `npx tsc --noEmit`, `npm run build`; record counts.
- [ ] **Step 2:** Start `npm run dev` (if the default port is busy, use the printed port), confirm the page answers HTTP 200, stop it. State that the visual result has not been seen.
- [ ] **Step 3: Owner acceptance (manual, owner only).** Tab "Key explorer", C major:
  - The table shows `I ii iii IV V vi vii°` with notes C D E F G A B, intervals J1 M2 M3 J4 J5 M6 M7, triads C Dm Em F G Am Bdim and sevenths Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5.
  - Click the degree `V`: the ideas G7, Gsus4, Gaug and G9 appear, each with its reason and "Tends to".
  - Click `Gaug`: the mast marks only G, B and D# (G distinct), and the detail lists the tones with degree and interval (`#5`, `aug5`). "Back to the key" restores the seven notes.
  - Switch Labels to Scale degrees or Intervals with a chord chosen: labels are relative to the chord root.
  - Pick A minor on the inner ring: the table shows `i ii° III iv v VI VII` and the ideas for minor; the extra minor-key paragraph appears.
  - Pick F# major: the vii° triad is `E#dim`.
  - Read every idea's reason and "Tends to" against your course; report corrections.
- [ ] **Step 4:** Whole-branch review by a fresh most-capable reviewer against the spec; fix confirmed issues test-first; record findings in the Progress log.

---

## Deferred (not in this plan)

- Free chord-extension builder (7th, aug, dis, 9, 11, 13 on any chord); triad explorer on adjacent string sets; playable voicings; audio.
- Tauri shell and installer (needs Rust and MSVC Build Tools).
- Accessibility follow-ups carried over from earlier branches (tab pattern, roving tabindex, spoken names of sharps and flats).
- The chosen chord resets when switching tabs (the explorer remounts); the key selection itself persists.

## Progress log

Append one line per event: date, task, status, and any error, correction or decision. Never delete lines.

| Date | Task | Status | Notes |
|------|------|--------|-------|
| 2026-10-19 | Plan | written | Baseline on `feat/key-explorer`: 18 test files, 318 tests passing |
| 2026-10-19 | Task 1 | done (7ba86d2) | Chord builder and diatonic degrees; review clean |
| 2026-10-19 | Task 2 | done (40177a4, fix 2743a82) | Ideas and explanations. Review found 3 Important: the `neighbours` text was false for minor keys (A minor to E minor changes the 6th, to D minor the 2nd), the `dominant` text claimed natural-minor v has a leading tone, and the 24-key test could not catch a wrong root. Fixed; the spec was updated to match the code |
| 2026-10-19 | Task 3 | done (b7e0cc2) | `ToneList` extracted from `ChordPanel`, `computeChordHighlights`; review clean |
| 2026-10-19 | Task 4 | done (6477915, fix 5c8b48a) | Harmony section in the Key explorer. Review found 1 Important: the chosen chord was hidden but not cleared when the key changed (G -> D -> G brought it back), a defect of this plan's own state design. Fixed with a render-time reset |
| 2026-10-19 | Final review (opus) | with fixes | 2 Important: chord tones needing a double sharp/flat fell back to `preferredNoteName` and sat on the wrong letter (E major `Baug` showed `G` instead of `F##`; 10 cases in E, B, F#, Db major and G#, D# minor); the 24-key test only checked pitch class, which the fallback preserves |
| 2026-10-19 | Fix wave | done (668f8fc) | `spellOnLetter` gained an optional `maxAccidentals` (default 1, so detection, scales and keys are unchanged); chord tones now allow `##` and `bb`; new letter + formula + written-pitch invariants. Scoped re-review: all addressed. Suite 20 files / 401 tests, tsc exit 0 |
| 2026-10-19 | Task 5 | partly done | Suite, tsc and build done by the controller. Owner acceptance in the browser (step 3) and the review of every idea's text against the course (the owner's job) are pending; nobody has seen the visual result |

### Rulings made during execution

- Implementers and reviewers ran on Sonnet; the final whole-branch review ran on Opus. No separate worktree. This branch is stacked on two unmerged branches (`feat/ui-and-chord-tones` -> `feat/key-explorer` -> `feat/key-harmony`).
- The IV/V explanation texts were corrected after review: `neighbours` is mode-specific (minor: v raises the 6th, iv lowers the 2nd) and `dominant` now says "in minor, the raised 7th". The owner had approved the earlier wording; the correction fixes a factual error in the spec text.
- The root test uses an independent oracle (a label starting with `#` means +1 semitone) instead of exposing `rootShift`.
- The chosen chord resets with the render-time "adjust state while rendering" pattern.
- Double accidentals are allowed in chord tones through a defaulted parameter of the shared `spellOnLetter`, against the reviewer's advice not to touch it, because the default changes no existing behavior and avoids duplicating the letter logic.
- Chord roots keep the single-accidental rule with the `preferredNoteName` fallback (`Gdim7` in F# major, `Ddim7` in D# minor, and `Gdim7` for the `#vii°7` of G# minor, which the spec did not list). Owner decision pending.
- The plan's Task 2 code block still shows the pre-correction explanation texts; the spec and the code are the source of truth.

### Questions for the owner (content)

1. Roots like `Gdim7` for the "#I°7" of F# major (really F##dim7) and `Ddim7` for the "#vii°7" of D# minor (really C##dim7): keep the plain names, or show the double-sharp names?
2. The IV/V texts and the section headings use major-key numerals ("Dominant (V)", "V -> I") even in minor keys, where the numerals are i, iv, v. Adapt them per mode?
3. `viim7b5` says it "tends to I, iii". Is `iii` a destination you teach, or should it read `I` only?
4. Read each idea's reason in the app against your course material.

### Deferred minors (not fixed)

- `QUALITIES` plain-object lookup accepts inherited keys such as `constructor`; unreachable from `getDegrees`. `rootShift: -1` branch unreachable and untested. Redundant labels (`ivm7`), very long `IdeaSpec` lines, redundant `active` alias and guard in `KeyExplorer`.
- Accessibility and layout: focus is lost after "Back to the key"; `Chord detail` is a labelled region nested in another; the degree table has no programmatic name; six columns may overflow narrow panels; `aria-label` on sections repeats the visible heading (prefer `aria-labelledby`); the idea reasons are not tied to their buttons; the chord highlights are not memoized; `aria-pressed` and the `.active` row are untested; a hard-coded rgba instead of the accent token.
- UX: the fretboard sits above the table and ideas, so clicking an idea low on the page redraws a fretboard that may be off-screen.
- The chosen chord resets when switching tabs (the explorer remounts); the key selection persists.
