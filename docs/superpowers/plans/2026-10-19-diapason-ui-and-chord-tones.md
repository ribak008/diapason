# Diapason UI and Chord Tones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the Diapason web app: Spanish interval notation (J / M / m / aug / dis), complete-inversion-first chord ranking, chord tones with degree and interval, and the full React UI (horizontal fretboard, controls, chord panel).

**Architecture:** Pure TypeScript core in `src/core` (already built, 124 passing tests) is extended in three small places; the React UI in `src/ui` and `src/app` is built on top of the existing pure helpers (`geometry`, `highlights`, `voicingState`). Three component test files already exist and define the component contracts.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-diapason-design.md`

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root.
- All code, identifiers, comments, UI copy and test names in **English**. UI copy neutral and professional. No regional slang.
- Strict TDD: write the failing test, run it and see it fail for the expected reason, then implement, then see it pass. Test command: `npx vitest run`.
- `src/core` stays pure: no React, no DOM, no Tauri imports, no mutable module state.
- String index convention: index 0 = lowest string (low E). Defined only in `src/core/tuning.ts`.
- Fret range 0-24; fret count shown is 12 or 24 (default 24).
- Interval notation (owner decision, 2026-10-19): perfect = `J`, major = `M`, minor = `m`, augmented = prefix `aug`, diminished = prefix `dis`.
- Chord ranking (owner decision, 2026-10-19): slash-chord format (`Am/C`); a complete inversion ranks above an extended chord missing its fifth.
- No external fonts, CDNs or network calls. Native `button` / `select` for keyboard access.
- The project is a git repository (private remote `https://github.com/ribak008/diapason`). Work only on branch `feat/ui-and-chord-tones`; never commit to `main`. **Every task ends with exactly one commit** made in its final "Record progress" step, using a conventional-commit subject (for example `feat(core): ...`, `feat(ui): ...`) and staging only the files that task lists. Never push (the controller pushes). Never add Co-Authored-By or AI attribution anywhere.
- Persistent memory is **not** Engram. Do not call `mem_save`. Record status and problems in the **Progress log** at the bottom of this file.
- Current baseline (verified 2026-10-19): `npx vitest run` -> 9 files, 154 tests pass. The three `.tsx` test files are not run yet because `vite.config.ts` includes only `*.test.ts`.
- `npx tsc --noEmit` reports "cannot find module" errors for `./Fretboard`, `./ChordPanel` (and later `./Controls`) until Tasks 4-6 create them. That is expected; any other type error is a bug.

## Review Focus

Failure modes the spec implies but the existing tests do not cover. Each has a test in the task that owns the code.

1. Switching from 24 to 12 frets while the chord voicing holds a fret above 12: the hidden fret must be dropped, not silently counted. (Task 6)
2. A voicing with a single sounding note: the panel shows the empty state and nothing crashes. (Task 6)
3. Hit targets must work from the keyboard (Enter and Space), not only the mouse. (Task 4)
4. Every chord template's degree labels must line up with its semitone intervals, otherwise tones get wrong degrees/intervals (e.g. dim7 seventh must be `dis7`). (Task 3)
5. Every degree used by a built-in scale must map to an interval name, otherwise the "intervals" label mode crashes for that scale. (Task 1)

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/core/intervals.ts` | modify | `J` notation, `dis5` fallback, new `intervalFromDegree` |
| `src/core/intervals.test.ts` | modify | updated names, new tests |
| `src/ui/highlights.ts` | modify | interval labels derived from degree |
| `src/ui/highlights.test.ts` | modify | updated names, tritone spelling test |
| `src/core/chords.ts` | modify | penalty 25; template degrees; `tones`, `inversion` on candidates |
| `src/core/chords.test.ts` | modify | new ranking + tones tests |
| `src/ui/ChordPanel.test.tsx` | modify | candidate factory + tones test |
| `vite.config.ts` | modify | include `.tsx` tests |
| `src/ui/Fretboard.tsx` | create | SVG horizontal fretboard |
| `src/ui/ChordPanel.tsx` | create | detected chord, inversion, tones, alternatives, clear |
| `src/ui/Controls.tsx` | create | `TheoryControls`, `FretCountControl` |
| `src/app/App.tsx` | rewrite | tabs and state wiring |
| `src/app/App.test.tsx` | modify | two review-focus tests |
| `src/app/styles.css` | create | styling |
| `src/main.tsx` | modify | import styles |

Task order matters: 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7.

---

### Task 1: Spanish interval notation (J / aug / dis)

**Files:**
- Modify: `src/core/intervals.ts`
- Modify: `src/core/intervals.test.ts`
- Modify: `src/ui/highlights.ts`
- Modify: `src/ui/highlights.test.ts`

**Interfaces:**
- Consumes: `pitchClassOf` from `src/core/notes.ts`.
- Produces: `intervalName(semitones: number): string` (now `J1 ... J8`, tritone fallback `dis5`); new `intervalFromDegree(degree: string): string` (throws on unknown label). Used by Task 3 and by `highlights.ts`.

- [ ] **Step 1: Update existing expectations and add new tests**

In `src/core/intervals.test.ts`, change the import from `./intervals` to also include `intervalFromDegree`, and add `import { SCALES } from './scales';`. Make these three exact replacements:

```ts
    const names = ['J1', 'm2', 'M2', 'm3', 'M3', 'J4', 'dis5', 'J5', 'm6', 'M6', 'm7', 'M7', 'J8'];
```
```ts
    expect(intervalName(24)).toBe('J1');
```
```ts
    expect(intervalName(-5)).toBe('J5');
```

Append at the end of the file:

```ts
describe('intervalFromDegree', () => {
  it.each([
    ['1', 'J1'],
    ['b2', 'm2'],
    ['2', 'M2'],
    ['b3', 'm3'],
    ['3', 'M3'],
    ['4', 'J4'],
    ['#4', 'aug4'],
    ['b5', 'dis5'],
    ['5', 'J5'],
    ['#5', 'aug5'],
    ['b6', 'm6'],
    ['6', 'M6'],
    ['bb7', 'dis7'],
    ['b7', 'm7'],
    ['7', 'M7'],
    ['9', 'M9'],
  ])('%s -> %s', (degree, expected) => {
    expect(intervalFromDegree(degree)).toBe(expected);
  });

  it('throws on an unknown degree label', () => {
    expect(() => intervalFromDegree('8')).toThrow();
  });

  it('maps every degree used by a built-in scale', () => {
    for (const scale of SCALES) {
      for (const degree of scale.degrees) {
        expect(() => intervalFromDegree(degree)).not.toThrow();
      }
    }
  });
});
```

In `src/ui/highlights.test.ts` make these exact replacements: line 12 `.toBe('P1')` -> `.toBe('J1')`; line 36 `.toBe('P5')` -> `.toBe('J5')`; line 37 `.toBe('P1')` -> `.toBe('J1')`. Make sure `getScale` is imported from `../core/scales` (add it to the existing import if missing), then append inside the existing top-level `describe` for `buildLabelMap` (or as a new `describe`):

```ts
describe('buildLabelMap: tritone spelling in intervals mode', () => {
  it('uses aug4 in Lydian and dis5 in Locrian', () => {
    expect(buildLabelMap(0, getScale('lydian'), 'intervals').get(6)).toBe('aug4');
    expect(buildLabelMap(0, getScale('locrian'), 'intervals').get(6)).toBe('dis5');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/core/intervals.test.ts src/ui/highlights.test.ts`
Expected: FAIL. `intervalFromDegree` is not exported; the `J1`/`J5` expectations fail because the code still returns `P1`/`P5`.

- [ ] **Step 3: Implement in `src/core/intervals.ts`**

Replace the `INTERVAL_NAMES` constant (line 3) and the `P8` return (line 12), and append `intervalFromDegree`:

```ts
const INTERVAL_NAMES = ['J1', 'm2', 'M2', 'm3', 'M3', 'J4', 'dis5', 'J5', 'm6', 'M6', 'm7', 'M7'] as const;
```
```ts
/** Interval name for a semitone distance. Exactly 12 is J8; other values wrap modulo the octave. */
export function intervalName(semitones: number): string {
  if (semitones === 12) return 'J8';
  return INTERVAL_NAMES[pitchClassOf(semitones)] as string;
}
```

Append at the end of the file:

```ts
const DEGREE_INTERVALS: Readonly<Record<string, string>> = {
  '1': 'J1',
  b2: 'm2',
  '2': 'M2',
  b3: 'm3',
  '3': 'M3',
  '4': 'J4',
  '#4': 'aug4',
  b5: 'dis5',
  '5': 'J5',
  '#5': 'aug5',
  b6: 'm6',
  '6': 'M6',
  bb7: 'dis7',
  b7: 'm7',
  '7': 'M7',
  '9': 'M9',
};

/** Interval name from a spelled degree label, so the tritone is aug4 or dis5 depending on the degree. */
export function intervalFromDegree(degree: string): string {
  const name = DEGREE_INTERVALS[degree];
  if (name === undefined) throw new Error(`Invalid degree label: "${degree}"`);
  return name;
}
```

In `src/ui/highlights.ts` change the import on line 2 and the `intervals` branch (line 39):

```ts
import { intervalFromDegree, intervalName } from '../core/intervals';
```
```ts
          : intervalFromDegree(scale.degrees[i] as string);
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run`
Expected: PASS for all files (the three `.tsx` files still do not run). Report the real counts.

- [ ] **Step 5: Record progress** in the Progress log, then make this task's single commit.

---

### Task 2: Complete inversion outranks a chord missing its fifth

**Files:**
- Modify: `src/core/chords.ts:50`
- Modify: `src/core/chords.test.ts` (row 40 of `KNOWN_CHORDS`; test at lines 81-85; one new test)

**Interfaces:**
- Consumes: existing `detectChord`.
- Produces: unchanged signatures. Scores change: missing fifth now costs 25, slash chord still 20.

- [ ] **Step 1: Update and add tests**

In `src/core/chords.test.ts` replace row 40 of `KNOWN_CHORDS`:

old:
```ts
  ['C6', [X, 3, 2, 2, 1, 0], 'C6'],
```
new:
```ts
  ['Am/C (first inversion of Am)', [X, 3, 2, 2, 1, 0], 'Am/C'],
```

Replace the test at lines 81-85:

old:
```ts
  it('offers alternative readings (C6 vs Am/C)', () => {
    const names = detectChord([X, 3, 2, 2, 1, 0]).map((c) => c.name);
    expect(names[0]).toBe('C6');
    expect(names).toContain('Am/C');
  });
```
new:
```ts
  it('offers alternative readings (Am/C vs C6)', () => {
    const names = detectChord([X, 3, 2, 2, 1, 0]).map((c) => c.name);
    expect(names[0]).toBe('Am/C');
    expect(names).toContain('C6');
  });
  it('ranks a complete inversion above an extended chord that omits its fifth', () => {
    const result = detectChord([X, 3, 2, 2, 1, 0]);
    expect(result.slice(0, 2).map((c) => c.name)).toEqual(['Am/C', 'C6']);
    expect(result[0]?.score).toBe(80);
    expect(result[1]?.score).toBe(75);
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/chords.test.ts`
Expected: FAIL in exactly three places: the `Am/C (first inversion of Am)` row, the `Am/C vs C6` test, and the new ranking test (current top is `C6` with 85).

- [ ] **Step 3: Implement**

In `src/core/chords.ts` line 50:

```ts
const MISSING_FIFTH_PENALTY = 25;
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run`
Expected: PASS. If any other `KNOWN_CHORDS` row flips, STOP and report the row and the new top candidate. Do not edit other expectations to make it pass; the owner decides.

- [ ] **Step 5: Record progress** in the Progress log.

---

### Task 3: Chord tones, degrees, intervals and inversion

**Files:**
- Modify: `src/core/chords.ts`
- Modify: `src/core/chords.test.ts`
- Modify: `src/ui/ChordPanel.test.tsx` (candidate factory only)

**Interfaces:**
- Consumes: `intervalFromDegree` (Task 1); `preferredNoteName`, `pitchClassOf`, `PitchClass` from `./notes`.
- Produces (used by Tasks 5 and 6):

```ts
export type Inversion = 'root' | 'first' | 'second' | 'third' | 'other';
export interface ChordTone {
  readonly note: string;          // e.g. "C"
  readonly pitchClass: PitchClass;
  readonly degree: string;        // e.g. "b3"
  readonly interval: string;      // e.g. "m3"
}
// ChordCandidate gains:
//   readonly inversion: Inversion;
//   readonly tones: readonly ChordTone[];   // sounding tones, lowest pitch first
```

- [ ] **Step 1: Write the failing tests**

Append to `src/core/chords.test.ts`, and add `CHORD_TEMPLATES` to the import from `./chords`:

```ts
describe('detectChord: tones and inversion', () => {
  it('lists the tones of Am/C from the bass up with degree and interval', () => {
    const best = detectChord([X, 3, 2, 2, 1, 0])[0];
    expect(best?.name).toBe('Am/C');
    expect(best?.inversion).toBe('first');
    expect(best?.tones).toEqual([
      { note: 'C', pitchClass: 0, degree: 'b3', interval: 'm3' },
      { note: 'E', pitchClass: 4, degree: '5', interval: 'J5' },
      { note: 'A', pitchClass: 9, degree: '1', interval: 'J1' },
    ]);
  });

  it('reports root position, second and third inversion', () => {
    expect(detectChord([X, 0, 2, 2, 1, 0])[0]).toMatchObject({ name: 'Am', inversion: 'root' });
    expect(detectChord([0, 0, 2, 2, 1, 0])[0]).toMatchObject({ name: 'Am/E', inversion: 'second' });
    expect(detectChord([1, X, 0, 0, 0, 1])[0]).toMatchObject({ name: 'G7/F', inversion: 'third' });
  });

  it('spells augmented and diminished tones with aug and dis', () => {
    const aug = detectChord([X, 3, 2, 1, 1, 0])[0];
    expect(aug?.name).toBe('Caug');
    expect(aug?.tones.map((t) => t.interval)).toEqual(['J1', 'M3', 'aug5']);
    const dim7 = detectChord([X, 3, 4, 2, 4, X])[0];
    expect(dim7?.name).toBe('Cdim7');
    expect(dim7?.tones.map((t) => t.interval)).toEqual(['J1', 'dis5', 'dis7', 'm3']);
  });

  it('keeps each template degree list aligned with its semitone intervals', () => {
    const SEMITONES: Record<string, number> = {
      '1': 0, b2: 1, '2': 2, b3: 3, '3': 4, '4': 5, '#4': 6, b5: 6, '5': 7,
      '#5': 8, b6: 8, '6': 9, bb7: 9, b7: 10, '7': 11, '9': 2,
    };
    for (const template of CHORD_TEMPLATES) {
      expect(template.degrees).toHaveLength(template.intervals.length);
      template.degrees.forEach((degree, i) => {
        expect(SEMITONES[degree], `${template.id} degree ${degree}`).toBe(
          (template.intervals[i] as number) % 12,
        );
      });
    }
  });
});
```

In `src/ui/ChordPanel.test.tsx` replace the `candidate` factory (lines 9-15):

```tsx
const candidate = (name: string, score: number): ChordCandidate => ({
  name,
  root: 0,
  quality: 'maj',
  bass: 0,
  score,
  inversion: 'root',
  tones: [],
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/chords.test.ts`
Expected: FAIL: `inversion` and `tones` are undefined; `template.degrees` is undefined.

- [ ] **Step 3: Implement in `src/core/chords.ts`**

Change the imports at the top:

```ts
import { noteAt } from './fretboard';
import { intervalFromDegree } from './intervals';
import { PitchClass, pitchClassOf, preferredNoteName } from './notes';
import { STANDARD_GUITAR, Tuning } from './tuning';
```

Replace the `ChordCandidate` interface and add the new types:

```ts
export type Inversion = 'root' | 'first' | 'second' | 'third' | 'other';

export interface ChordTone {
  readonly note: string;
  readonly pitchClass: PitchClass;
  /** Degree label relative to the candidate root, e.g. "b3". */
  readonly degree: string;
  /** Interval name relative to the candidate root, e.g. "m3". */
  readonly interval: string;
}

export interface ChordCandidate {
  /** Display name, e.g. "Cmaj7" or "G/B". */
  readonly name: string;
  readonly root: PitchClass;
  /** Template id, e.g. "maj", "m7b5". */
  readonly quality: string;
  readonly bass: PitchClass;
  /** Higher is better; candidates are returned best first. */
  readonly score: number;
  /** Which chord tone is in the bass. */
  readonly inversion: Inversion;
  /** Sounding chord tones, lowest pitch first. */
  readonly tones: readonly ChordTone[];
}

interface ChordTemplate {
  readonly id: string;
  readonly symbol: string;
  /** Semitones above the root. */
  readonly intervals: readonly number[];
  /** Spelled degree label for each entry of `intervals`, same order. */
  readonly degrees: readonly string[];
}
```

Replace the `CHORD_TEMPLATES` array:

```ts
export const CHORD_TEMPLATES: readonly ChordTemplate[] = [
  { id: 'maj', symbol: '', intervals: [0, 4, 7], degrees: ['1', '3', '5'] },
  { id: 'min', symbol: 'm', intervals: [0, 3, 7], degrees: ['1', 'b3', '5'] },
  { id: 'dim', symbol: 'dim', intervals: [0, 3, 6], degrees: ['1', 'b3', 'b5'] },
  { id: 'aug', symbol: 'aug', intervals: [0, 4, 8], degrees: ['1', '3', '#5'] },
  { id: 'sus2', symbol: 'sus2', intervals: [0, 2, 7], degrees: ['1', '2', '5'] },
  { id: 'sus4', symbol: 'sus4', intervals: [0, 5, 7], degrees: ['1', '4', '5'] },
  { id: '5', symbol: '5', intervals: [0, 7], degrees: ['1', '5'] },
  { id: '6', symbol: '6', intervals: [0, 4, 7, 9], degrees: ['1', '3', '5', '6'] },
  { id: 'm6', symbol: 'm6', intervals: [0, 3, 7, 9], degrees: ['1', 'b3', '5', '6'] },
  { id: '7', symbol: '7', intervals: [0, 4, 7, 10], degrees: ['1', '3', '5', 'b7'] },
  { id: 'maj7', symbol: 'maj7', intervals: [0, 4, 7, 11], degrees: ['1', '3', '5', '7'] },
  { id: 'm7', symbol: 'm7', intervals: [0, 3, 7, 10], degrees: ['1', 'b3', '5', 'b7'] },
  { id: 'm7b5', symbol: 'm7b5', intervals: [0, 3, 6, 10], degrees: ['1', 'b3', 'b5', 'b7'] },
  { id: 'dim7', symbol: 'dim7', intervals: [0, 3, 6, 9], degrees: ['1', 'b3', 'b5', 'bb7'] },
  { id: 'add9', symbol: 'add9', intervals: [0, 2, 4, 7], degrees: ['1', '9', '3', '5'] },
  { id: '9', symbol: '9', intervals: [0, 2, 4, 7, 10], degrees: ['1', '9', '3', '5', 'b7'] },
];
```

Add these two helpers just above `detectChord`:

```ts
function inversionOf(bassDegree: string): Inversion {
  if (bassDegree === '1') return 'root';
  if (bassDegree === '3' || bassDegree === 'b3') return 'first';
  if (bassDegree === '5' || bassDegree === 'b5' || bassDegree === '#5') return 'second';
  if (bassDegree === '7' || bassDegree === 'b7' || bassDegree === 'bb7') return 'third';
  return 'other';
}

/** Tones for one reading; `ordered` holds the distinct sounding pitch classes, lowest pitch first. */
function buildTones(
  root: PitchClass,
  template: ChordTemplate,
  ordered: readonly PitchClass[],
): ChordTone[] {
  return ordered.map((pitchClass) => {
    const index = template.intervals.indexOf(pitchClassOf(pitchClass - root));
    const degree = template.degrees[index] as string;
    return {
      note: preferredNoteName(pitchClass),
      pitchClass,
      degree,
      interval: intervalFromDegree(degree),
    };
  });
}
```

Replace `detectChord` entirely:

```ts
/** Names the chord for a voicing; ranked candidates, best first. Empty when nothing matches. */
export function detectChord(voicing: Voicing, tuning: Tuning = STANDARD_GUITAR): ChordCandidate[] {
  const pitches = voicingPitches(voicing, tuning);
  if (pitches.length === 0) return [];
  const bass = pitchClassOf(Math.min(...pitches));
  const pitchClasses = [...new Set(pitches.map(pitchClassOf))];
  if (pitchClasses.length < 2) return [];
  const ordered = [...new Set([...pitches].sort((a, b) => a - b).map(pitchClassOf))];

  // Bass first so ties favor root-position readings, then ascending pitch class.
  const roots = [bass, ...pitchClasses.filter((pc) => pc !== bass).sort((a, b) => a - b)];
  const candidates: ChordCandidate[] = [];
  for (const root of roots) {
    const observed = new Set(pitchClasses.map((pc) => pitchClassOf(pc - root)));
    for (const template of CHORD_TEMPLATES) {
      const match = matchTemplate(observed, template);
      if (!match) continue;
      const slash = root !== bass;
      const score =
        BASE_SCORE - (slash ? SLASH_PENALTY : 0) - (match.missingFifth ? MISSING_FIFTH_PENALTY : 0);
      const name =
        preferredNoteName(root) + template.symbol + (slash ? `/${preferredNoteName(bass)}` : '');
      const tones = buildTones(root, template, ordered);
      candidates.push({
        name,
        root,
        quality: template.id,
        bass,
        score,
        inversion: inversionOf((tones[0] as ChordTone).degree),
        tones,
      });
    }
  }
  // Array.prototype.sort is stable, so generation order breaks ties.
  return candidates.sort((a, b) => b.score - a.score);
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run`
Expected: PASS for all existing `.ts` test files plus the four new tests. If `G7/F` or `Am/E` is not the top candidate, STOP and report the actual candidate list; do not weaken the assertion.

- [ ] **Step 5: Record progress** in the Progress log.

---

### Task 4: Fretboard component (and enable `.tsx` tests)

**Files:**
- Modify: `vite.config.ts`
- Create: `src/ui/Fretboard.tsx`
- Modify: `src/ui/Fretboard.test.tsx` (two added tests)

**Interfaces:**
- Consumes: `fretLabelFrets`, `fretLineX`, `markerFrets`, `noteCenterX`, `OPEN_COLUMN_X`, `stringY` from `./geometry`; `HighlightedPosition` from `./highlights`; `OpenMark` from `./voicingState`; `STANDARD_GUITAR`; `pitchClassOf`, `preferredNoteName`.
- Produces (used by Task 6):

```ts
export interface FretboardProps {
  fretCount: 12 | 24;
  highlights: readonly HighlightedPosition[];
  openMarks?: readonly OpenMark[];
  onPositionClick?: (string: number, fret: number) => void;
}
export function Fretboard(props: FretboardProps): JSX.Element;
```

Contract (from the existing test file): `.fret-number` per fret 1..fretCount; `.note-dot` per highlight with `.root` for root role and an SVG `<text>` child holding the label; hit targets only when `onPositionClick` is given, each `role="button"` with `aria-label` `String {n} ({name}), fret {f}` or `String {n} ({name}), open string` (`n` = string index + 1), calling `onPositionClick(stringIndex, fret)`; `.open-mark.open` / `.open-mark.muted` per matching `openMarks` entry.

- [ ] **Step 1: Add the two review-focus tests**

Append inside the `describe('Fretboard', ...)` block of `src/ui/Fretboard.test.tsx`:

```tsx
  it('does not offer hit targets beyond the shown frets', () => {
    const { queryByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={() => {}} />,
    );
    expect(queryByLabelText('String 1 (E), fret 12')).not.toBeNull();
    expect(queryByLabelText('String 1 (E), fret 13')).toBeNull();
  });

  it('activates a hit target with Enter and Space', () => {
    const onClick = vi.fn();
    const { getByLabelText } = render(
      <Fretboard fretCount={12} highlights={[]} onPositionClick={onClick} />,
    );
    const target = getByLabelText('String 2 (A), fret 5');
    fireEvent.keyDown(target, { key: 'Enter' });
    fireEvent.keyDown(target, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick).toHaveBeenCalledWith(1, 5);
  });
```

- [ ] **Step 2: Run to verify the config problem**

Run: `npx vitest run src/ui/Fretboard.test.tsx`
Expected: FAIL with "No test files found" (the include pattern only matches `*.test.ts`).

- [ ] **Step 3: Enable `.tsx` tests**

Edit `vite.config.ts` (use the Edit tool, not `sed`):

old:
```ts
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
```
new:
```ts
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] },
```

- [ ] **Step 4: Run to verify the expected failure**

Run: `npx vitest run src/ui/Fretboard.test.tsx`
Expected: FAIL: cannot resolve `./Fretboard`. If instead you see `document is not defined`, the `// @vitest-environment jsdom` docblock is not honored by Vitest 5: STOP, look up the current Vitest 5 per-file environment option in the docs (ctx7), and record it in the Progress log before choosing a config. Do not guess.

- [ ] **Step 5: Implement `src/ui/Fretboard.tsx`**

```tsx
import { pitchClassOf, preferredNoteName } from '../core/notes';
import { STANDARD_GUITAR } from '../core/tuning';
import {
  fretLabelFrets,
  fretLineX,
  markerFrets,
  noteCenterX,
  OPEN_COLUMN_X,
  stringY,
} from './geometry';
import { HighlightedPosition } from './highlights';
import { OpenMark } from './voicingState';

const BOARD_WIDTH = 1000;
const BOARD_HEIGHT = 150;
const PAD_LEFT = 50;
const PAD_RIGHT = 20;
const PAD_TOP = 24;
const PAD_BOTTOM = 36;
const DOT_RADIUS = 12;
const HIT_HEIGHT = 24;
const STRING_COUNT = STANDARD_GUITAR.strings.length;
const STRING_INDEXES = Array.from({ length: STRING_COUNT }, (_, i) => i);

export interface FretboardProps {
  fretCount: 12 | 24;
  highlights: readonly HighlightedPosition[];
  openMarks?: readonly OpenMark[];
  onPositionClick?: (string: number, fret: number) => void;
}

function stringName(string: number): string {
  return preferredNoteName(pitchClassOf(STANDARD_GUITAR.strings[string] as number));
}

function hitLabel(string: number, fret: number): string {
  const base = `String ${string + 1} (${stringName(string)})`;
  return fret === 0 ? `${base}, open string` : `${base}, fret ${fret}`;
}

export function Fretboard({ fretCount, highlights, openMarks, onPositionClick }: FretboardProps) {
  const lineX = (fret: number) => fretLineX(fret, fretCount, BOARD_WIDTH);
  const centerX = (fret: number) => noteCenterX(fret, fretCount, BOARD_WIDTH);
  const y = (string: number) => stringY(string, STRING_COUNT, BOARD_HEIGHT);

  const hitTargets = onPositionClick
    ? STRING_INDEXES.flatMap((string) =>
        [0, ...fretLabelFrets(fretCount)].map((fret) => {
          const x = fret === 0 ? OPEN_COLUMN_X - 14 : lineX(fret - 1);
          const width = fret === 0 ? 28 : lineX(fret) - lineX(fret - 1);
          return (
            <rect
              key={`hit-${string}-${fret}`}
              className="hit"
              role="button"
              tabIndex={0}
              aria-label={hitLabel(string, fret)}
              x={x}
              y={y(string) - HIT_HEIGHT / 2}
              width={width}
              height={HIT_HEIGHT}
              onClick={() => onPositionClick(string, fret)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onPositionClick(string, fret);
                }
              }}
            />
          );
        }),
      )
    : null;

  return (
    <svg
      className="fretboard"
      viewBox={`${-PAD_LEFT} ${-PAD_TOP} ${BOARD_WIDTH + PAD_LEFT + PAD_RIGHT} ${
        BOARD_HEIGHT + PAD_TOP + PAD_BOTTOM
      }`}
      role="group"
      aria-label="Guitar fretboard"
    >
      {markerFrets(fretCount).map(({ fret, double }) => {
        const x = (lineX(fret - 1) + lineX(fret)) / 2;
        return double ? (
          <g key={`inlay-${fret}`} className="inlay">
            <circle cx={x} cy={BOARD_HEIGHT * 0.25} r={5} />
            <circle cx={x} cy={BOARD_HEIGHT * 0.75} r={5} />
          </g>
        ) : (
          <circle key={`inlay-${fret}`} className="inlay" cx={x} cy={BOARD_HEIGHT / 2} r={5} />
        );
      })}

      {Array.from({ length: fretCount + 1 }, (_, fret) => (
        <line
          key={`fret-${fret}`}
          className={fret === 0 ? 'nut' : 'fret-line'}
          x1={lineX(fret)}
          x2={lineX(fret)}
          y1={0}
          y2={BOARD_HEIGHT}
        />
      ))}

      {STRING_INDEXES.map((string) => (
        <line
          key={`string-${string}`}
          className="string-line"
          x1={0}
          x2={BOARD_WIDTH}
          y1={y(string)}
          y2={y(string)}
        />
      ))}

      {fretLabelFrets(fretCount).map((fret) => (
        <text key={`num-${fret}`} className="fret-number" x={centerX(fret)} y={BOARD_HEIGHT + 22}>
          {fret}
        </text>
      ))}

      {openMarks?.map((mark, string) => {
        if (mark === 'unset') return null;
        return mark === 'open' ? (
          <circle
            key={`mark-${string}`}
            className="open-mark open"
            cx={OPEN_COLUMN_X}
            cy={y(string)}
            r={7}
          />
        ) : (
          <text key={`mark-${string}`} className="open-mark muted" x={OPEN_COLUMN_X} y={y(string)}>
            ×
          </text>
        );
      })}

      {highlights.map(({ string, fret, label, role }) => (
        <g key={`dot-${string}-${fret}`} className={`note-dot ${role}`}>
          <circle cx={centerX(fret)} cy={y(string)} r={DOT_RADIUS} />
          <text x={centerX(fret)} y={y(string)}>
            {label}
          </text>
        </g>
      ))}

      {hitTargets}
    </svg>
  );
}
```

- [ ] **Step 6: Run to verify pass**

Run: `npx vitest run src/ui/Fretboard.test.tsx`
Expected: PASS (7 tests: the 5 existing plus 2 new).

- [ ] **Step 7: Record progress** in the Progress log.

---

### Task 5: ChordPanel component

**Files:**
- Create: `src/ui/ChordPanel.tsx`
- Modify: `src/ui/ChordPanel.test.tsx` (one added test)

**Interfaces:**
- Consumes: `ChordCandidate`, `Inversion` from `../core/chords` (Task 3).
- Produces (used by Task 6):

```ts
export interface ChordPanelProps {
  candidates: readonly ChordCandidate[];
  canClear: boolean;
  onClear: () => void;
}
export function ChordPanel(props: ChordPanelProps): JSX.Element;
```

Contract (from the existing test file): empty list shows text matching `/No chord detected/` and no `.chord-best`; the first candidate renders in `.chord-best` with `textContent` exactly its name; each other candidate renders in one `.chord-alt` whose name is findable by `getByText`; a button named `Clear voicing` is always present, calls `onClear`, and is disabled when `canClear` is false.

- [ ] **Step 1: Add the tones test**

Append inside the `describe('ChordPanel', ...)` block of `src/ui/ChordPanel.test.tsx`:

```tsx
  it('shows the inversion and the tones of the best candidate', () => {
    const best: ChordCandidate = {
      name: 'Am/C',
      root: 9,
      quality: 'min',
      bass: 0,
      score: 80,
      inversion: 'first',
      tones: [
        { note: 'C', pitchClass: 0, degree: 'b3', interval: 'm3' },
        { note: 'E', pitchClass: 4, degree: '5', interval: 'J5' },
        { note: 'A', pitchClass: 9, degree: '1', interval: 'J1' },
      ],
    };
    const { container, getByText } = render(
      <ChordPanel candidates={[best]} canClear onClear={() => {}} />,
    );
    expect(getByText('1st inversion')).toBeTruthy();
    const rows = [...container.querySelectorAll('.chord-tone')].map((row) => row.textContent);
    expect(rows).toEqual(['Cb3m3', 'E5J5', 'A1J1']);
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/ChordPanel.test.tsx`
Expected: FAIL: cannot resolve `./ChordPanel`.

- [ ] **Step 3: Implement `src/ui/ChordPanel.tsx`**

```tsx
import { ChordCandidate, Inversion } from '../core/chords';

export interface ChordPanelProps {
  candidates: readonly ChordCandidate[];
  canClear: boolean;
  onClear: () => void;
}

const INVERSION_LABELS: Readonly<Record<Inversion, string>> = {
  root: 'Root position',
  first: '1st inversion',
  second: '2nd inversion',
  third: '3rd inversion',
  other: 'Other bass note',
};

function Tones({ candidate }: { candidate: ChordCandidate }) {
  return (
    <ul className="chord-tones" aria-label={`Tones of ${candidate.name}`}>
      {candidate.tones.map((tone) => (
        <li key={tone.pitchClass} className="chord-tone">
          <span className="tone-note">{tone.note}</span>
          <span className="tone-degree">{tone.degree}</span>
          <span className="tone-interval">{tone.interval}</span>
        </li>
      ))}
    </ul>
  );
}

export function ChordPanel({ candidates, canClear, onClear }: ChordPanelProps) {
  const [best, ...alternatives] = candidates;
  return (
    <section className="chord-panel" aria-label="Detected chord">
      {best ? (
        <>
          <p className="chord-best">{best.name}</p>
          <p className="chord-inversion">{INVERSION_LABELS[best.inversion]}</p>
          <Tones candidate={best} />
          {alternatives.map((alt) => (
            <details key={alt.name} className="chord-alt">
              <summary>{alt.name}</summary>
              <p className="chord-inversion">{INVERSION_LABELS[alt.inversion]}</p>
              <Tones candidate={alt} />
            </details>
          ))}
        </>
      ) : (
        <p className="chord-empty">No chord detected. Set at least two different notes.</p>
      )}
      <button type="button" onClick={onClear} disabled={!canClear}>
        Clear voicing
      </button>
    </section>
  );
}
```

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/ChordPanel.test.tsx`
Expected: PASS (4 tests).

- [ ] **Step 5: Record progress** in the Progress log.

---

### Task 6: Controls, App wiring and styles

**Files:**
- Create: `src/ui/Controls.tsx`
- Rewrite: `src/app/App.tsx`
- Modify: `src/app/App.test.tsx` (two added tests)
- Create: `src/app/styles.css`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: `Fretboard`, `ChordPanel`; `computeHighlights`, `DisplayMode` from `../ui/highlights`; `cycleOpenString`, `EMPTY_VOICING_STATE`, `openMarks`, `toggleFret`, `toVoicing`, `voicingHighlights`, `VoicingState` from `../ui/voicingState`; `detectChord`; `getScale`, `SCALES`; `noteName`.
- Produces: `App` (named export, no props). Controls (labels are part of the existing test contract): `Root note` (select, option values `'0'`-`'11'`), `Scale` (select, `''` = single note, otherwise a scale id), `Labels` (select: `names` | `degrees` | `intervals`), `Frets` (select: `'24'` | `'12'`).

- [ ] **Step 1: Add the two review-focus tests**

Append inside the `describe('App', ...)` block of `src/app/App.test.tsx`:

```tsx
  it('drops frets beyond the shown range when switching to 12 frets', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 2 (A), fret 14'));
    fireEvent.click(getByLabelText('String 3 (D), fret 14'));
    expect(container.querySelector('.chord-best')).not.toBeNull();
    fireEvent.change(getByLabelText('Frets'), { target: { value: '12' } });
    expect(container.querySelector('.chord-best')).toBeNull();
  });

  it('shows the empty state for a single sounding note', () => {
    const { container, getByRole, getByLabelText, getByText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Chord detector' }));
    fireEvent.click(getByLabelText('String 2 (A), fret 3'));
    expect(container.querySelector('.chord-best')).toBeNull();
    expect(getByText(/No chord detected/)).toBeTruthy();
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/App.test.tsx`
Expected: FAIL: all App tests fail (`App.tsx` still renders only a heading).

- [ ] **Step 3: Implement `src/ui/Controls.tsx`**

```tsx
import { noteName } from '../core/notes';
import { SCALES } from '../core/scales';
import { DisplayMode } from './highlights';

const ROOTS = Array.from({ length: 12 }, (_, pc) => pc);

export interface TheoryControlsProps {
  root: number;
  onRootChange: (root: number) => void;
  scaleId: string;
  onScaleChange: (scaleId: string) => void;
  mode: DisplayMode;
  onModeChange: (mode: DisplayMode) => void;
}

export function TheoryControls({
  root,
  onRootChange,
  scaleId,
  onScaleChange,
  mode,
  onModeChange,
}: TheoryControlsProps) {
  return (
    <>
      <div className="control">
        <label htmlFor="root-select">Root note</label>
        <select
          id="root-select"
          value={root}
          onChange={(event) => onRootChange(Number(event.target.value))}
        >
          {ROOTS.map((pc) => (
            <option key={pc} value={pc}>
              {noteName(pc, 'sharp')}
            </option>
          ))}
        </select>
      </div>
      <div className="control">
        <label htmlFor="scale-select">Scale</label>
        <select
          id="scale-select"
          value={scaleId}
          onChange={(event) => onScaleChange(event.target.value)}
        >
          <option value="">Single note (no scale)</option>
          {SCALES.map((scale) => (
            <option key={scale.id} value={scale.id}>
              {scale.name}
            </option>
          ))}
        </select>
      </div>
      <div className="control">
        <label htmlFor="labels-select">Labels</label>
        <select
          id="labels-select"
          value={mode}
          onChange={(event) => onModeChange(event.target.value as DisplayMode)}
        >
          <option value="names">Note names</option>
          <option value="degrees">Scale degrees</option>
          <option value="intervals">Intervals</option>
        </select>
      </div>
    </>
  );
}

export interface FretCountControlProps {
  fretCount: 12 | 24;
  onFretCountChange: (fretCount: 12 | 24) => void;
}

export function FretCountControl({ fretCount, onFretCountChange }: FretCountControlProps) {
  return (
    <div className="control">
      <label htmlFor="frets-select">Frets</label>
      <select
        id="frets-select"
        value={fretCount}
        onChange={(event) => onFretCountChange(event.target.value === '12' ? 12 : 24)}
      >
        <option value="24">24</option>
        <option value="12">12</option>
      </select>
    </div>
  );
}
```

- [ ] **Step 4: Implement `src/app/App.tsx`** (replaces the placeholder)

```tsx
import { useMemo, useState } from 'react';
import { detectChord } from '../core/chords';
import { getScale } from '../core/scales';
import { ChordPanel } from '../ui/ChordPanel';
import { FretCountControl, TheoryControls } from '../ui/Controls';
import { Fretboard } from '../ui/Fretboard';
import { computeHighlights, DisplayMode } from '../ui/highlights';
import {
  cycleOpenString,
  EMPTY_VOICING_STATE,
  openMarks,
  toggleFret,
  toVoicing,
  voicingHighlights,
  VoicingState,
} from '../ui/voicingState';

type Tab = 'notes' | 'chords';

export function App() {
  const [tab, setTab] = useState<Tab>('notes');
  const [fretCount, setFretCount] = useState<12 | 24>(24);
  const [root, setRoot] = useState(0);
  const [scaleId, setScaleId] = useState('');
  const [mode, setMode] = useState<DisplayMode>('names');
  const [voicing, setVoicing] = useState<VoicingState>(EMPTY_VOICING_STATE);

  const highlights = useMemo(
    () => computeHighlights(root, scaleId === '' ? null : getScale(scaleId), mode, fretCount),
    [root, scaleId, mode, fretCount],
  );
  const candidates = useMemo(() => detectChord(toVoicing(voicing)), [voicing]);
  // Open strings are drawn as rings in the open column, so only fretted notes get labeled dots.
  const chordHighlights = useMemo(
    () => voicingHighlights(voicing, candidates[0]?.root ?? null).filter((h) => h.fret > 0),
    [voicing, candidates],
  );

  const changeFretCount = (next: 12 | 24) => {
    setFretCount(next);
    // A fret that is no longer on the board must not keep sounding in the detected chord.
    setVoicing((prev) => prev.map((s) => (typeof s === 'number' && s > next ? null : s)));
  };

  const handlePositionClick = (string: number, fret: number) => {
    setVoicing((prev) =>
      fret === 0 ? cycleOpenString(prev, string) : toggleFret(prev, string, fret),
    );
  };

  return (
    <main className="app">
      <h1>Diapason</h1>
      <div role="tablist" aria-label="Mode" className="tabs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notes'}
          onClick={() => setTab('notes')}
        >
          Notes &amp; scales
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'chords'}
          onClick={() => setTab('chords')}
        >
          Chord detector
        </button>
      </div>

      <div className="controls">
        {tab === 'notes' && (
          <TheoryControls
            root={root}
            onRootChange={setRoot}
            scaleId={scaleId}
            onScaleChange={setScaleId}
            mode={mode}
            onModeChange={setMode}
          />
        )}
        <FretCountControl fretCount={fretCount} onFretCountChange={changeFretCount} />
      </div>

      {tab === 'notes' ? (
        <Fretboard fretCount={fretCount} highlights={highlights} />
      ) : (
        <>
          <p className="hint">
            Click a fret to set one note per string. Click the circle left of the nut to cycle
            open, muted and unset.
          </p>
          <Fretboard
            fretCount={fretCount}
            highlights={chordHighlights}
            openMarks={openMarks(voicing)}
            onPositionClick={handlePositionClick}
          />
          <ChordPanel
            candidates={candidates}
            canClear={voicing.some((s) => s !== null)}
            onClear={() => setVoicing(EMPTY_VOICING_STATE)}
          />
        </>
      )}
    </main>
  );
}
```

- [ ] **Step 5: Create `src/app/styles.css` and import it**

```css
:root {
  color-scheme: dark;
  --bg: #0f1420;
  --panel: #18202f;
  --text: #e8edf5;
  --muted: #9aa8bd;
  --line: #3a4760;
  --accent: #4cc2ff;
  --root: #ffb347;
  --dot: #8ee0a1;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: system-ui, 'Segoe UI', sans-serif;
}

.app { max-width: 1200px; margin: 0 auto; padding: 16px 24px 48px; }
h1 { margin: 0 0 12px; font-size: 1.5rem; }

.tabs { display: flex; gap: 8px; margin-bottom: 16px; }
.tabs button, .chord-panel button {
  background: var(--panel); color: var(--text); border: 1px solid var(--line);
  border-radius: 6px; padding: 8px 14px; font: inherit; cursor: pointer;
}
.tabs button[aria-selected='true'] { border-color: var(--accent); color: var(--accent); }
button:disabled { opacity: 0.5; cursor: default; }
button:focus-visible, select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

.controls { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
.control { display: flex; flex-direction: column; gap: 4px; }
.control label { color: var(--muted); font-size: 0.85rem; }
.control select {
  background: var(--panel); color: var(--text); border: 1px solid var(--line);
  border-radius: 6px; padding: 6px 8px; font: inherit;
}

.hint { color: var(--muted); margin: 0 0 8px; }

.fretboard { width: 100%; height: auto; background: var(--panel); border-radius: 8px; }
.fretboard .nut { stroke: var(--text); stroke-width: 4; }
.fretboard .fret-line { stroke: var(--line); stroke-width: 2; }
.fretboard .string-line { stroke: var(--muted); stroke-width: 1.5; }
.fretboard .inlay { fill: var(--line); }
.fretboard .fret-number { fill: var(--muted); font-size: 12px; text-anchor: middle; }
.fretboard .note-dot circle { fill: var(--dot); }
.fretboard .note-dot.root circle { fill: var(--root); }
.fretboard .note-dot text {
  fill: #0b1220; font-size: 11px; font-weight: 700; text-anchor: middle; dominant-baseline: central;
}
.fretboard .open-mark.open { fill: none; stroke: var(--dot); stroke-width: 2; }
.fretboard .open-mark.muted {
  fill: var(--muted); font-size: 18px; text-anchor: middle; dominant-baseline: central;
}
.fretboard .hit { fill: transparent; cursor: pointer; }
.fretboard .hit:hover { fill: rgba(76, 194, 255, 0.18); }
.fretboard .hit:focus-visible { outline: 2px solid var(--accent); }

.chord-panel { margin-top: 16px; padding: 16px; background: var(--panel); border-radius: 8px; }
.chord-best { margin: 0; font-size: 2.2rem; font-weight: 700; }
.chord-inversion { margin: 4px 0 8px; color: var(--muted); }
.chord-tones { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 0 0 12px; }
.chord-tone { display: flex; gap: 8px; padding: 6px 10px; border: 1px solid var(--line); border-radius: 6px; }
.tone-note { font-weight: 700; }
.tone-degree, .tone-interval { color: var(--muted); }
.chord-alt { margin: 8px 0; }
.chord-alt summary { cursor: pointer; }
.chord-empty { color: var(--muted); }
```

In `src/main.tsx` add as the first import line:

```tsx
import './app/styles.css';
```

- [ ] **Step 6: Run to verify pass**

Run: `npx vitest run`
Expected: PASS for the whole suite (core, helpers, Fretboard, ChordPanel, App). Report the real file and test counts.

- [ ] **Step 7: Record progress** in the Progress log.

---

### Task 7: Whole-project verification and independent review

**Files:** none modified, except fixes found by the review.

- [ ] **Step 1:** Run `npx vitest run`. Expected: all files pass. Record counts.
- [ ] **Step 2:** Run `npx tsc --noEmit`. Expected: exit code 0 with no output.
- [ ] **Step 3:** Run `npm run build`. Expected: `tsc` and `vite build` both succeed.
- [ ] **Step 4:** Start `npm run dev`, confirm Vite serves a local URL and the page responds, then stop it. State explicitly that the visual result has NOT been seen.
- [ ] **Step 5: Owner acceptance (manual, owner only).** In the browser:
  - Notes & scales tab: pick D with no scale: every D on the neck is highlighted (open D string, 5th fret of A, and so on).
  - Pick A with Minor pentatonic and Labels = Intervals: labels read `J1`, `m3`, `J4`, `J5`, `m7`.
  - Pick C with Lydian and Labels = Intervals: the F# shows `aug4`.
  - Chord detector tab: enter `x 3 2 0 1 0` -> `C`; enter `x 3 2 2 1 0` -> `Am/C` first, "1st inversion", tones `C b3 m3`, `E 5 J5`, `A 1 J1`, and `C6` under the alternatives.
  - Switch Frets to 12 and back: the board redraws and the 12th fret keeps its double dot.
- [ ] **Step 6: Independent review.** Dispatch a fresh-context reviewer over `src/core/chords.ts`, `src/core/intervals.ts`, `src/ui/*.tsx`, `src/app/App.tsx` against the spec. Fix confirmed issues test-first. Record findings in the Progress log.

---

## Deferred (not in this plan)

- **Tauri desktop shell and Windows installer.** Blocked until the owner installs Rust (rustup) and Visual Studio Build Tools with "Desktop development with C++". Needs its own small plan.
- **Triad explorer** (pick a triad and string set, show the three inversions on the neck). Not in the approved spec; the owner has not yet decided v1 or v2.
- ~~`git init`~~ Done 2026-10-19: repository created and pushed; see Global Constraints.

## Progress log

Append one line per event: date, task, status, and any error, correction or decision. Never delete lines.

| Date | Task | Status | Notes |
|------|------|--------|-------|
| 2026-10-19 | Plan | written | Baseline: 9 test files, 154 tests passing; `.tsx` tests not run yet |
| 2026-10-19 | Task 1 | done (3ec2d37) | Spanish interval notation; review clean |
| 2026-10-19 | Task 2 | done (33bf0e4) | Penalty 25; only the `Am/C` row flipped; review clean |
| 2026-10-19 | Task 3 | done (f3f6a51) | Tones, degrees, intervals, inversion; review clean |
| 2026-10-19 | Task 4 | done (69922ad) | Fretboard; `.tsx` tests enabled; jsdom docblock works under Vitest 5.0.5 |
| 2026-10-19 | Task 5 | done (8360783) | ChordPanel; review clean |
| 2026-10-19 | Task 6 | done (90f7406) | Controls, App, styles; build ok; dev server answered HTTP 200 |
| 2026-10-19 | Final review (opus) | with fixes | 3 Important: tone spelling (E major third shown as `Ab`), misleading empty state, root dropdown vs board spelling. Defect in this plan's Task 3 code: it used `preferredNoteName` for tone names |
| 2026-10-19 | Fix wave | done (76fc40b) | All 3 fixed plus hint wording; scoped re-review: all addressed, no new breakage. Suite 13 files / 210 tests, tsc exit 0 |
| 2026-10-19 | Task 7 | partly done | Suite, tsc, build and dev-server check done by the controller. Step 5 (owner manual acceptance in the browser) is still pending. Visual result has not been seen by anyone yet |

### Rulings made during execution

- Git exists now, so the plan was amended: one conventional commit per task on `feat/ui-and-chord-tones`, implementers never push.
- Implementers do not edit this Progress log; the controller does.
- Implementers and reviewers ran on Sonnet; the final whole-branch review ran on Opus.
- No separate worktree; the feature branch is the isolation.
- Tone note names are spelled from the chord root plus the degree letter step, falling back to `preferredNoteName` on a double accidental (so the `bb7` of C shows as `A`).
- The root dropdown uses `preferredNoteName` (flats, except F#), matching the board and chord names. Owner may prefer sharps for some keys; a spelled-root selector can come later.
- Empty-state message has two texts, selected by an optional `soundingCount` prop.
- Everything else from the final review stays deferred (below).

### Deferred minors (not fixed)

- `intervalFromDegree` uses a plain-object lookup (inherited keys such as `constructor` would not throw); two separate degree grammars (`intervalFromDegree` vs `degreeToSemitones`).
- Tone spans have no separators for assistive tech; `other` inversion label for a 9th in the bass; `as string` casts in `buildTones` rely on an invariant.
- Fretboard: 150 tab stops on a 24-fret board (consider roving tabindex), no `aria-pressed` on hit targets, Enter key auto-repeat, outline on SVG rects may clip, dots overlap on frets 21-24, 4-character labels overflow the dot, string aria-labels number low E as "String 1".
- Tabs: `role="tab"` without `aria-controls`/tabpanel/arrow keys. Do not switch the svg to `role="img"` in chord mode (it would hide the buttons).
- In chord mode, open strings show a ring with no note label or root colour.
- Dead code only used by tests: `degreeLabel`, `scalePitchClasses`; `intervalName` only used as `intervalName(0)`.
- App test "same fret again" asserts only `not.toBe('C')`.

### Not in this plan

Tauri shell and installer (blocked on Rust and MSVC Build Tools); triad explorer (v1 or v2 undecided).
