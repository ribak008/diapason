# Augmented and Diminished Ideas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add nine augmented and diminished chord ideas (4 in major keys, 5 in natural minor keys) to the key explorer, so that the ideas per degree become major `5, 3, 2, 4, 5, 2, 2` (23) and natural minor `3, 1, 4, 3, 2, 2, 2` (17).

**Architecture:** Pure data. Nine new `IdeaSpec` rows in `src/core/harmony.ts` reuse the existing `rootShift` and the existing `aug` and `dim7` qualities; `buildChord` already spells them, and the key explorer already renders every idea of a degree, so no engine or UI code changes. All the work is in the tests: the lists and counts that mention ideas, the exact Spanish texts, and new musical invariants checked in all 24 keys.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-more-ideas-design.md` (approved by the owner on 2026-10-20; section 4 holds the ideas and their Spanish wording). Read `docs/superpowers/STATUS.md` for conventions and process. Section 8 of the spec (added in Task 2) records what this plan found.

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root. Work branch: `feat/aug-dim-ideas` (based on `feat/triad-explorer`). Do not switch branches. Do not push.
- Baseline before this plan: **27 test files / 720 tests passing** (not the 714 that `STATUS.md` still says; the gold star commit added 6), `npx tsc --noEmit` clean, `npm run build` ok. Expected totals after each task (computed by applying this plan to a scratch copy of the project and running the suite after every step): Task 1 = 27 files / 746 tests, Task 2 = 27 / 746 (docs only). Per file in Task 1: `src/core/harmony.test.ts` 66 -> 87 tests, `src/ui/KeyExplorer.test.tsx` 21 -> 25, `src/app/spanish.test.tsx` 131 -> 132.
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** The Spanish reasons are neutral Spanish, impersonal (no voseo, no regional forms), copied character for character from spec section 4. They are repeated verbatim in this plan; the same text appears in `harmony.ts` and in the exact-text table `WHY_ES`.
- Ids, labels and placement (spec section 4): ids `major-1-aug`, `major-2-passing-dim7`, `major-4-passing-dim7`, `major-5-passing-dim7`, `minor-1-passing-dim7`, `minor-3-aug`, `minor-3-passing-dim7`, `minor-4-passing-dim7`, `minor-6-passing-dim7`; labels `Iaug`, `#II°7`, `#IV°7`, `#V°7`, `#i°7`, `IIIaug`, `#III°7`, `#iv°7`, `#VI°7`. Each new idea goes AFTER the existing ideas of its degree. Passing diminished chords use `rootShift: 1` (a raised root, like the existing `#I°7`); the augmented ones use `rootShift: 0`.
- Nothing else changes: the 31 existing ideas and their texts, chord detection (`CHORD_TEMPLATES` stays at 16 entries), the explanation texts and the UI structure. No new chord quality, no new component, no new colour or CSS.
- A raised root that would need a double sharp keeps the existing fallback (`shiftName` -> `preferredNoteName`), for example `#II°7` in F# major is `Adim7`, not `G##dim7`. This is the owner's open question 1; do not change it here.
- Strict TDD: write the failing tests, see them fail for the expected reason, implement, see them pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`. DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)` (already true in the files edited here).
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution** (this overrides any default attribution instruction). Avoid bulk `sed` rewrites of test files.
- Scratch scripts go in the session scratchpad, never inside the project.

## Review Focus

The failure modes the spec implies that are most likely to bite, most likely first. Each one has a pinning test in Task 1.

1. **A raised root that needs a double sharp.** The nine ideas add 13 fallback roots in 7 keys (E, B and F# major; F#, C#, G# and D# minor), so `#II°7` of F# major must show `Adim7` (not `G##dim7`, not a wrong letter) and the chord tones must stay letter-faithful with no triple accidentals. Pinned by 18 new rows in `DOUBLE_ACCIDENTAL_CASES`, by the existing "every idea is spelled consistently" test that now covers the new ideas in all 24 keys, by "keeps a plain root for a passing diminished chord that would need a double sharp (F# major, ii)" and by the English sweep over F# major and D# minor.
2. **A new idea in the wrong place of its degree.** The spec puts each one after the existing ideas, and the list order is what the owner sees. Pinned by the exact C major and A minor tables (23 and 17 rows), by the per-degree counts in all 24 keys, and by "ends the ideas of degree I ...", "puts a passing diminished chord last ..." and "lists the new ideas of A minor ...".
3. **"Tends to" pointing to a numeral the key does not have, or to the wrong degree.** Minor keys use `ii°`, `iv`, `v`, `VII`; a passing chord must lead to the NEXT degree. Pinned by "adds the nine augmented and diminished ideas under their degree, each leading to a numeral of its key" (24 keys, 9 ideas each).
4. **A passing or augmented chord that does not do what its reason says.** A passing diminished root must sit a semitone below the root of the chord it leads to and every note must move by step; the raised fifth of an augmented chord must rise a semitone into the chord it leads to. A wrong `rootShift` or a wrong target silently breaks both. Pinned by "writes a passing diminished chord a semitone below the chord it leads to, every note moving by step" and "raises the fifth of the new augmented ideas a semitone into the chord they lead to" (both over 24 keys).
5. **English words, voseo or a typo in the nine new Spanish texts.** Pinned by the exact-text table (`WHY_ES` grows from 7 to 16 of 40 reasons), by the English guard sweeps that click every idea (23 in C major, 17 in A minor) and by the new sweep over F# major and D# minor.

Not pinned on purpose (owner decisions): several diminished seventh ideas of one key contain the same four pitches (see "Findings" below and STATUS question 27).

### Findings (run on a scratch copy of the project with the real `buildChord` and degree code)

- **Theory confirmed.** The notes in spec section 4 (C major and A minor) are exactly what the engine produces: `Caug` `C E G#`, `D#dim7` `D# F# A C`, `F#dim7` `F# A C Eb`, `G#dim7` `G# B D F`; `A#dim7` `A# C# E G`, `Caug`, `C#dim7` `C# E G Bb`, `D#dim7`, `F#dim7`. The "tends to" of every idea is a numeral of its key. The 480 ideas of the 24 keys (12 major keys x 23 + 12 minor keys x 17) keep letter-faithful spelling with at most two accidentals and the right pitch class and interval for every tone. In all 24 keys each passing chord has its root a semitone below the root of the next degree's triad and every note at most a whole step from a note of that triad; the fifth of `Iaug` rises into the third of IV and the fifth of `IIIaug` rises into the tonic.
- **Fallback roots (spec section 5, owner question 1).** 13 of the new roots fall back to a plain name: E major `#II°7` -> `Gdim7`; B major `#II°7` -> `Ddim7`, `#V°7` -> `Gdim7`; F# major `#II°7` -> `Adim7`, `#V°7` -> `Ddim7`; F# minor `#i°7` -> `Gdim7`; C# minor `#i°7` -> `Ddim7`, `#iv°7` -> `Gdim7`; G# minor `#i°7` -> `Adim7`, `#iv°7` -> `Ddim7`; D# minor `#i°7` -> `Edim7`, `#III°7` -> `Gdim7`, `#iv°7` -> `Adim7`. With the 3 existing ones, 16 of the 480 ideas show a plain name where the strict spelling would be `X##dim7`.
- **Identical sounds.** A diminished seventh repeats every three semitones, so in one key several dim7 ideas have exactly the same four pitches. C major: `#II°7` `D#dim7` and `#IV°7` `F#dim7`; `#V°7` `G#dim7` and the existing `vii°7` `Bdim7`. A minor: `#i°7` `A#dim7` and `#III°7` `C#dim7`; `#iv°7` `D#dim7` and `#VI°7` `F#dim7`. They differ only in spelling and in the chord they lead to (which is what the reasons say). Not an error.
- **Discrepancies between the spec and reality** (none changes a note, a numeral or a Spanish text; all are recorded in Task 2): (a) the spec names the branch `feat/more-ideas`; the work is on `feat/aug-dim-ideas`, on top of `feat/triad-explorer`, and its stack list is outdated; (b) section 5 presents the double-sharp fallback as an existing, rare behaviour; the new ideas make it 16 roots in 7 keys, not 3; (c) the spec does not say that some dim7 ideas of one key are the same chord; (d) the `IIIaug` reason says "y todo el acorde conduce hacia i", but `Caug` and `Am` share two notes (C and E) and only G# moves; (e) `STATUS.md` says 714 tests, the real baseline is 720. No factual error was found in any note, interval, numeral or "tends to" of section 4.

---

## File Structure

| File | Change |
|---|---|
| `src/core/harmony.ts` | nine new `IdeaSpec` rows (4 in `MAJOR_IDEAS`, 5 in `MINOR_IDEAS`) |
| `src/core/harmony.test.ts` | new rows in the C major / A minor tables, new counts, `AUG_DIM_IDEAS` table and three musical-invariant tests, 18 new double-accidental rows, 9 exact texts |
| `src/ui/KeyExplorer.test.tsx` | degree V list and count, four new tests (degrees I, ii/IV/V, A minor, F# major) |
| `src/app/spanish.test.tsx` | sweeps expect 23 and 17 ideas; new sweep over F# major and D# minor |
| `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-19-more-ideas-design.md`, `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md` | Task 2 documentation |

---

### Task 1: The nine ideas in the engine, with the tests that list and count ideas

**Files:**
- Modify: `src/core/harmony.ts`
- Test: `src/core/harmony.test.ts`, `src/ui/KeyExplorer.test.tsx`, `src/app/spanish.test.tsx`

**Interfaces:**
- Consumes (existing): `IdeaSpec` rows (`id`, `degree`, `rootShift: -1 | 0 | 1`, `quality`, `label`, `why`, `tendsTo`), the `aug` and `dim7` qualities of `QUALITIES`, `getDegrees(position, mode): readonly DegreeInfo[]` (exported with `DegreeInfo`, `HarmonyChord`), `getKey`, `CIRCLE_POSITIONS`, `parseNote`, `pitchClassOf`.
- Produces: the nine ideas under the degrees named in the Global Constraints; per-degree counts `[5, 3, 2, 4, 5, 2, 2]` (major) and `[3, 1, 4, 3, 2, 2, 2]` (minor) in every key. No signature, type or export changes; Task 2 relies on the final totals (27 files / 746 tests).

- [ ] **Step 1: Write the failing tests**

All tests first. Apply every edit of this step; do not touch `src/core/harmony.ts` yet.

In `src/core/harmony.test.ts`:

Replace:

```ts
import { HarmonyChord, buildChord, explanationFor, getDegrees } from './harmony';
```

with:

```ts
import { DegreeInfo, HarmonyChord, buildChord, explanationFor, getDegrees } from './harmony';
```

Replace:

```ts
  [7, 'major', 'vii°7', 'Cdim7', ['C', 'Eb', 'Gb', 'Bbb'], null, null],
];
```

with:

```ts
  [7, 'major', 'vii°7', 'Cdim7', ['C', 'Eb', 'Gb', 'Bbb'], null, null],
  // The augmented and diminished ideas of the "more ideas" spec: single sharps, then fallbacks to a plain root.
  [5, 'major', 'Iaug', 'Baug', ['B', 'D#', 'F##'], ['1', '3', '#5'], ['J1', 'M3', 'aug5']],
  [6, 'major', 'Iaug', 'F#aug', ['F#', 'A#', 'C##'], null, null],
  [2, 'major', '#II°7', 'E#dim7', ['E#', 'G#', 'B', 'D'], ['1', 'b3', 'b5', 'bb7'], ['J1', 'm3', 'dis5', 'dis7']],
  [3, 'major', '#II°7', 'B#dim7', ['B#', 'D#', 'F#', 'A'], null, null],
  [4, 'major', '#II°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [6, 'major', '#II°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
  [8, 'major', '#IV°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'major', '#V°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [6, 'major', '#V°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'minor', 'IIIaug', 'Baug', ['B', 'D#', 'F##'], null, null],
  [6, 'minor', 'IIIaug', 'F#aug', ['F#', 'A#', 'C##'], null, null],
  [4, 'minor', '#i°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [5, 'minor', '#i°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
  [6, 'minor', '#i°7', 'Edim7', ['E', 'G', 'Bb', 'Db'], null, null],
  [6, 'minor', '#III°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [4, 'minor', '#iv°7', 'Gdim7', ['G', 'Bb', 'Db', 'Fb'], null, null],
  [5, 'minor', '#iv°7', 'Ddim7', ['D', 'F', 'Ab', 'Cb'], null, null],
  [6, 'minor', '#iv°7', 'Adim7', ['A', 'C', 'Eb', 'Gb'], null, null],
];
```

Replace the whole `C_MAJOR_IDEAS` constant (from its `const` line to its closing `];`) with:

```ts
const C_MAJOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['Imaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['I6', 'C6', ['C', 'E', 'G', 'A']],
  ['I7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['#I°7', 'C#dim7', ['C#', 'E', 'G', 'Bb']],
  ['Iaug', 'Caug', ['C', 'E', 'G#']],
  ['ii7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['II7', 'D7', ['D', 'F#', 'A', 'C']],
  ['#II°7', 'D#dim7', ['D#', 'F#', 'A', 'C']],
  ['iii7', 'Em7', ['E', 'G', 'B', 'D']],
  ['III7', 'E7', ['E', 'G#', 'B', 'D']],
  ['IVmaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['IVmaj7#11', 'Fmaj7#11', ['F', 'A', 'C', 'E', 'B']],
  ['iv', 'Fm', ['F', 'Ab', 'C']],
  ['#IV°7', 'F#dim7', ['F#', 'A', 'C', 'Eb']],
  ['V7', 'G7', ['G', 'B', 'D', 'F']],
  ['Vsus4', 'Gsus4', ['G', 'C', 'D']],
  ['Vaug', 'Gaug', ['G', 'B', 'D#']],
  ['V9', 'G9', ['G', 'B', 'D', 'F', 'A']],
  ['#V°7', 'G#dim7', ['G#', 'B', 'D', 'F']],
  ['vi7', 'Am7', ['A', 'C', 'E', 'G']],
  ['VI7', 'A7', ['A', 'C#', 'E', 'G']],
  ['viim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['vii°7', 'Bdim7', ['B', 'D', 'F', 'Ab']],
];
```

Replace the whole `A_MINOR_IDEAS` constant (from its `const` line to its closing `];`) with:

```ts
const A_MINOR_IDEAS: ReadonlyArray<readonly [string, string, readonly string[]]> = [
  ['im7', 'Am7', ['A', 'C', 'E', 'G']],
  ['im6', 'Am6', ['A', 'C', 'E', 'F#']],
  ['#i°7', 'A#dim7', ['A#', 'C#', 'E', 'G']],
  ['iim7b5', 'Bm7b5', ['B', 'D', 'F', 'A']],
  ['IIImaj7', 'Cmaj7', ['C', 'E', 'G', 'B']],
  ['III7', 'C7', ['C', 'E', 'G', 'Bb']],
  ['IIIaug', 'Caug', ['C', 'E', 'G#']],
  ['#III°7', 'C#dim7', ['C#', 'E', 'G', 'Bb']],
  ['ivm7', 'Dm7', ['D', 'F', 'A', 'C']],
  ['IV7', 'D7', ['D', 'F#', 'A', 'C']],
  ['#iv°7', 'D#dim7', ['D#', 'F#', 'A', 'C']],
  ['V7', 'E7', ['E', 'G#', 'B', 'D']],
  ['vm7', 'Em7', ['E', 'G', 'B', 'D']],
  ['VImaj7', 'Fmaj7', ['F', 'A', 'C', 'E']],
  ['#VI°7', 'F#dim7', ['F#', 'A', 'C', 'Eb']],
  ['VII7', 'G7', ['G', 'B', 'D', 'F']],
  ['#vii°7', 'G#dim7', ['G#', 'B', 'D', 'F']],
];
```

Replace:

```ts
  it('has the planned number of ideas per degree', () => {
    expect(getDegrees(0, 'major').map((d) => d.ideas.length)).toEqual([4, 2, 2, 3, 4, 2, 2]);
    expect(getDegrees(0, 'minor').map((d) => d.ideas.length)).toEqual([2, 1, 2, 2, 2, 1, 2]);
  });
```

with:

```ts
  it('has the planned number of ideas per degree, in every key', () => {
    for (const position of CIRCLE_POSITIONS) {
      expect(getDegrees(position, 'major').map((d) => d.ideas.length), `major ${position}`).toEqual([5, 3, 2, 4, 5, 2, 2]);
      expect(getDegrees(position, 'minor').map((d) => d.ideas.length), `minor ${position}`).toEqual([3, 1, 4, 3, 2, 2, 2]);
    }
  });
```

Replace:

```ts
    expect(v?.map((i) => i.tendsTo)).toEqual(['I', 'V', 'I', 'I']);
    expect(getDegrees(0, 'major')[0]?.ideas.map((i) => i.tendsTo)).toEqual([null, null, 'IV', 'ii']);
  });
```

with:

```ts
    expect(v?.map((i) => i.tendsTo)).toEqual(['I', 'V', 'I', 'I', 'vi']);
    expect(getDegrees(0, 'major')[0]?.ideas.map((i) => i.tendsTo)).toEqual([null, null, 'IV', 'ii', 'IV']);
  });

  it('adds the nine augmented and diminished ideas under their degree, each leading to a numeral of its key', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label, tendsTo] of AUG_DIM_IDEAS) {
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id);
        expect(idea?.label, where).toBe(label);
        expect(idea?.tendsTo, where).toBe(tendsTo);
        const target = degrees.findIndex((d) => d.numeral === tendsTo);
        expect(target, `${where}: "${tendsTo}" is not a numeral of the key`).toBeGreaterThanOrEqual(0);
        if (label.includes('°7')) expect(target, where).toBe(degree);
      }
    }
  });

  it('writes a passing diminished chord a semitone below the chord it leads to, every note moving by step', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label] of AUG_DIM_IDEAS) {
        if (!label.includes('°7')) continue;
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id) as HarmonyChord;
        const next = degrees[degree] as DegreeInfo;
        expect(pitchClassOf(idea.rootPitchClass + 1), where).toBe(next.triad.rootPitchClass);
        const targetPitchClasses = next.triad.tones.map((t) => t.pitchClass);
        for (const tone of idea.tones) {
          const nearest = Math.min(
            ...targetPitchClasses.map((pc) => {
              const distance = pitchClassOf(pc - tone.pitchClass);
              return Math.min(distance, 12 - distance);
            }),
          );
          expect(nearest, `${where}: ${tone.note} is more than a whole step from ${next.triad.name}`).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it('raises the fifth of the new augmented ideas a semitone into the chord they lead to', () => {
    for (const position of CIRCLE_POSITIONS) {
      for (const [mode, id, degree, label, tendsTo] of AUG_DIM_IDEAS) {
        if (!label.includes('aug')) continue;
        const degrees = getDegrees(position, mode);
        const where = `${getKey(position, mode).name} ${id}`;
        const idea = (degrees[degree - 1] as DegreeInfo).ideas.find((i) => i.id === id) as HarmonyChord;
        const fifth = idea.tones[2];
        expect(fifth?.degree, where).toBe('#5');
        const target = degrees.find((d) => d.numeral === tendsTo) as DegreeInfo;
        expect(target.triad.tones.map((t) => t.pitchClass), where).toContain(pitchClassOf((fifth?.pitchClass ?? 0) + 1));
      }
    }
  });
```

Replace:

```ts
const ideaRows = (position: number, mode: KeyMode) =>
```

with:

```ts
/** The nine ideas added by the "more ideas" spec: mode, id, degree, label, where the chord tends to go. */
const AUG_DIM_IDEAS: ReadonlyArray<readonly [KeyMode, string, number, string, string]> = [
  ['major', 'major-1-aug', 1, 'Iaug', 'IV'],
  ['major', 'major-2-passing-dim7', 2, '#II°7', 'iii'],
  ['major', 'major-4-passing-dim7', 4, '#IV°7', 'V'],
  ['major', 'major-5-passing-dim7', 5, '#V°7', 'vi'],
  ['minor', 'minor-1-passing-dim7', 1, '#i°7', 'ii°'],
  ['minor', 'minor-3-aug', 3, 'IIIaug', 'i'],
  ['minor', 'minor-3-passing-dim7', 3, '#III°7', 'iv'],
  ['minor', 'minor-4-passing-dim7', 4, '#iv°7', 'v'],
  ['minor', 'minor-6-passing-dim7', 6, '#VI°7', 'VII'],
];

const ideaRows = (position: number, mode: KeyMode) =>
```

Replace:

```ts
  ['minor-7-leading-dim7', 'Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i.'],
];
```

with:

```ts
  ['minor-7-leading-dim7', 'Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i.'],
  ['major-1-aug', 'Sube la 5.ª de la tríada de tónica un semitono, y esta sube hacia la 3.ª de IV: una tónica inquieta que empuja hacia IV.'],
  ['major-2-passing-dim7', 'Acorde disminuido de paso entre ii y iii: sus notas avanzan por grados conjuntos hacia iii.'],
  ['major-4-passing-dim7', 'Acorde disminuido de paso entre IV y V: sus notas avanzan por grados conjuntos hacia V.'],
  ['major-5-passing-dim7', 'Acorde disminuido de paso entre V y vi: sus notas avanzan por grados conjuntos hacia vi.'],
  ['minor-1-passing-dim7', 'Acorde disminuido de paso entre i y ii°: sus notas avanzan por grados conjuntos hacia ii°.'],
  ['minor-3-aug', 'Del menor armónico: su 5.ª aumentada es la sensible, que sube a la tónica de i, y todo el acorde conduce hacia i.'],
  ['minor-3-passing-dim7', 'Acorde disminuido de paso entre III y iv: sus notas avanzan por grados conjuntos hacia iv.'],
  ['minor-4-passing-dim7', 'Acorde disminuido de paso entre iv y v: sus notas avanzan por grados conjuntos hacia v.'],
  ['minor-6-passing-dim7', 'Acorde disminuido de paso entre VI y VII: sus notas avanzan por grados conjuntos hacia VII.'],
];
```

In `src/ui/KeyExplorer.test.tsx`:

Replace:

```tsx
    expect(names).toEqual(['G7', 'Gsus4', 'Gaug', 'G9']);
    expect(container.querySelectorAll('.idea-why')).toHaveLength(4);
```

with:

```tsx
    expect(names).toEqual(['G7', 'Gsus4', 'Gaug', 'G9', 'G#dim7']);
    expect(container.querySelectorAll('.idea-why')).toHaveLength(5);
```

Replace:

```tsx
  it('draws a chosen idea on the fretboard with only its root distinct', () => {
```

with:

```tsx
  it('ends the ideas of degree I with the augmented tonic, which tends to IV', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.click(getByLabelText('Grado I'));
    const names = [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    expect(names).toEqual(['Cmaj7', 'C6', 'C7', 'C#dim7', 'Caug']);
    const tends = [...container.querySelectorAll('.idea-tends')].map((n) => n.textContent);
    expect(tends[4]).toBe('Tiende a: IV');
  });

  it('puts a passing diminished chord last under ii, IV and V of C major, leading to the next degree', () => {
    const { container, getByLabelText } = renderExplorer();
    for (const [grade, name, tends] of [
      ['ii', 'D#dim7', 'iii'],
      ['IV', 'F#dim7', 'V'],
      ['V', 'G#dim7', 'vi'],
    ] as const) {
      fireEvent.click(getByLabelText(`Grado ${grade}`));
      const items = [...container.querySelectorAll('.degree-ideas li')];
      const last = items[items.length - 1];
      expect(last?.querySelector('.idea-name')?.textContent, grade).toBe(name);
      expect(last?.querySelector('.idea-tends')?.textContent, grade).toBe(`Tiende a: ${tends}`);
      expect(last?.querySelector('.idea-why')?.textContent, grade).toContain('de paso');
    }
  });

  it('lists the new ideas of A minor under their degrees and draws the augmented III', () => {
    const { container, getByLabelText, getByRole } = renderExplorer(A_MINOR);
    const namesAt = (grade: string) => {
      fireEvent.click(getByLabelText(`Grado ${grade}`));
      return [...container.querySelectorAll('.idea-name')].map((n) => n.textContent);
    };
    expect(namesAt('i')).toEqual(['Am7', 'Am6', 'A#dim7']);
    expect(namesAt('iv')).toEqual(['Dm7', 'D7', 'D#dim7']);
    expect(namesAt('VI')).toEqual(['Fmaj7', 'F#dim7']);
    expect(namesAt('III')).toEqual(['Cmaj7', 'C7', 'Caug', 'C#dim7']);
    fireEvent.click(getByRole('button', { name: 'IIIaug Caug' }));
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G#']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['C']));
  });

  it('keeps a plain root for a passing diminished chord that would need a double sharp (F# major, ii)', () => {
    const { container, getByLabelText, getByRole } = renderExplorer({ position: 6, mode: 'major' });
    fireEvent.click(getByLabelText('Grado ii'));
    fireEvent.click(getByRole('button', { name: '#II°7 Adim7' }));
    expect(text(container, '.detail-name')).toBe('Adim7');
    expect(dotLabels(container)).toEqual(new Set(['A', 'C', 'Eb', 'Gb']));
  });

  it('draws a chosen idea on the fretboard with only its root distinct', () => {
```

In `src/app/spanish.test.tsx`:

Replace:

```tsx
    expect(clicked).toBe(19);
  });
```

with:

```tsx
    expect(clicked).toBe(23);
  });
```

Replace:

```tsx
    expect(clicked).toBe(12);
  });
});
```

with:

```tsx
    expect(clicked).toBe(17);
  });

  it('has no English words in any idea of F# major and D# minor, where raised roots fall back to plain names', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    fireEvent.click(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)'));
    const major = sweepDegrees(container, getByLabelText, [
      'Grado I',
      'Grado ii',
      'Grado iii',
      'Grado IV',
      'Grado V',
      'Grado vi',
      'Grado vii°',
    ]);
    expect(major).toBe(23);
    fireEvent.click(getByLabelText('D# menor, 6 sostenidos (también Eb menor)'));
    const minor = sweepDegrees(container, getByLabelText, [
      'Grado i',
      'Grado ii°',
      'Grado III',
      'Grado iv',
      'Grado v',
      'Grado VI',
      'Grado VII',
    ]);
    expect(minor).toBe(17);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/core/harmony.test.ts src/ui/KeyExplorer.test.tsx src/app/spanish.test.tsx`
Expected: FAIL, 34 failed | 210 passed (244): `src/core/harmony.test.ts` 26 failed | 61 passed (87), `src/ui/KeyExplorer.test.tsx` 5 failed | 20 passed (25), `src/app/spanish.test.tsx` 3 failed | 129 passed (132). The failures are the 18 new `spells ... on the correct letters` rows (`expected undefined to be 'Baug'` and similar), the C major and A minor tables, "has the planned number of ideas per degree, in every key", "keeps the planned "tends to" for the dominant ideas", the three new invariant tests, "keep the approved reasons", the four changed or new KeyExplorer tests, and the three English sweeps (`expected 19 to be 23`, `expected 12 to be 17`, and the new F# major / D# minor sweep). Nothing else fails.

- [ ] **Step 3: Implement the nine rows**

In `src/core/harmony.ts`, insert each group of rows before the row named, so that every new idea comes after the existing ideas of its degree. Eight insertions, four in `MAJOR_IDEAS` and four in `MINOR_IDEAS`:

Insert before the line that starts with `{ id: 'major-2-m7',`:

```ts
  { id: 'major-1-aug', degree: 1, rootShift: 0, quality: 'aug', label: 'Iaug', why: 'Sube la 5.ª de la tríada de tónica un semitono, y esta sube hacia la 3.ª de IV: una tónica inquieta que empuja hacia IV.', tendsTo: 'IV' },
```

Insert before the line that starts with `{ id: 'major-3-m7',`:

```ts
  { id: 'major-2-passing-dim7', degree: 2, rootShift: 1, quality: 'dim7', label: '#II°7', why: 'Acorde disminuido de paso entre ii y iii: sus notas avanzan por grados conjuntos hacia iii.', tendsTo: 'iii' },
```

Insert before the line that starts with `{ id: 'major-5-7',`:

```ts
  { id: 'major-4-passing-dim7', degree: 4, rootShift: 1, quality: 'dim7', label: '#IV°7', why: 'Acorde disminuido de paso entre IV y V: sus notas avanzan por grados conjuntos hacia V.', tendsTo: 'V' },
```

Insert before the line that starts with `{ id: 'major-6-m7',`:

```ts
  { id: 'major-5-passing-dim7', degree: 5, rootShift: 1, quality: 'dim7', label: '#V°7', why: 'Acorde disminuido de paso entre V y vi: sus notas avanzan por grados conjuntos hacia vi.', tendsTo: 'vi' },
```

Insert before the line that starts with `{ id: 'minor-2-m7b5',`:

```ts
  { id: 'minor-1-passing-dim7', degree: 1, rootShift: 1, quality: 'dim7', label: '#i°7', why: 'Acorde disminuido de paso entre i y ii°: sus notas avanzan por grados conjuntos hacia ii°.', tendsTo: 'ii°' },
```

Insert before the line that starts with `{ id: 'minor-4-m7',`:

```ts
  { id: 'minor-3-aug', degree: 3, rootShift: 0, quality: 'aug', label: 'IIIaug', why: 'Del menor armónico: su 5.ª aumentada es la sensible, que sube a la tónica de i, y todo el acorde conduce hacia i.', tendsTo: 'i' },
  { id: 'minor-3-passing-dim7', degree: 3, rootShift: 1, quality: 'dim7', label: '#III°7', why: 'Acorde disminuido de paso entre III y iv: sus notas avanzan por grados conjuntos hacia iv.', tendsTo: 'iv' },
```

Insert before the line that starts with `{ id: 'minor-5-7',`:

```ts
  { id: 'minor-4-passing-dim7', degree: 4, rootShift: 1, quality: 'dim7', label: '#iv°7', why: 'Acorde disminuido de paso entre iv y v: sus notas avanzan por grados conjuntos hacia v.', tendsTo: 'v' },
```

Insert before the line that starts with `{ id: 'minor-7-7',`:

```ts
  { id: 'minor-6-passing-dim7', degree: 6, rootShift: 1, quality: 'dim7', label: '#VI°7', why: 'Acorde disminuido de paso entre VI y VII: sus notas avanzan por grados conjuntos hacia VII.', tendsTo: 'VII' },
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/core/harmony.test.ts src/ui/KeyExplorer.test.tsx src/app/spanish.test.tsx`
Expected: PASS (87 + 25 + 132 tests).

- [ ] **Step 5: Verify the whole project**

Run: `npx tsc --noEmit` (expected: no output), `npm test` (expected: 27 files, 746 tests pass) and `npm run build` (expected: ok).

- [ ] **Step 6: Commit**

```bash
git add src/core/harmony.ts src/core/harmony.test.ts src/ui/KeyExplorer.test.tsx src/app/spanish.test.tsx
git commit -m "feat: add augmented and diminished ideas to the key explorer"
```

---

### Task 2: Documentation and owner acceptance

**Files:**
- Modify: `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-19-more-ideas-design.md`, `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md` (Progress log)

**Interfaces:**
- Consumes: the final suite numbers from Task 1 (27 files / 746 tests).
- Produces: an up-to-date handoff for the next session. No code.

- [ ] **Step 1: Update `docs/superpowers/STATUS.md`**

`STATUS.md` uses CRLF line endings; edit it with the Edit tool and do not rewrite the whole file. Each `old` text occurs exactly once; apply the replacements in this order.

1. Replace:

```text
updated 2026-10-20 on branch `feat/triad-explorer` (the top of the branch stack
```

with:

```text
updated 2026-10-20 on branch `feat/aug-dim-ideas` (the top of the branch stack
```

2. Replace:

```text
Current state on `feat/triad-explorer`: 27 test files, 714 tests pass (`feat/practice-triad-marking` had 650);
```

with:

```text
Current state on `feat/aug-dim-ideas`: 27 test files, 746 tests pass (`feat/triad-explorer` had 720, `feat/practice-triad-marking` had 650);
```

3. Replace:

```text
**Spec only** (9 more augmented/diminished ideas); not implemented | (no code) |
```

with:

```text
**Spec only** (9 more augmented/diminished ideas); implemented later on `feat/aug-dim-ideas` (row 9) | (no code) |
```

4. Replace:

```text
| 8 | `feat/triad-explorer` | (this branch) |
```

with:

```text
| 8 | `feat/triad-explorer` | `a54452b` |
```

5. Replace:

```text
(`triadShapes`) | 27 / 714 |
```

with:

```text
(`triadShapes`) | 27 / 720 |
| 9 | `feat/aug-dim-ideas` | (this branch) | The 9 augmented and diminished chord ideas of the `more-ideas` spec (4 in major keys, 5 in natural minor keys; 23 and 17 ideas in all) | 27 / 746 |
```

6. Replace:

```text
merge in stack order (1 -> 8) into `main`
```

with:

```text
merge in stack order (1 -> 9) into `main`
```

7. Replace:

```text
`feat/more-ideas` has no code yet; if it is implemented later it will touch `src/core/harmony.ts` and tests that list ideas.
```

with:

```text
`feat/more-ideas` holds only the spec; its ideas are implemented on `feat/aug-dim-ideas` (`src/core/harmony.ts` and the tests that list ideas).
```

8. Replace:

```text
ideas per degree (19 major, 12 natural minor)
```

with:

```text
ideas per degree (23 major, 17 natural minor)
```

9. Replace:

```text
`more-ideas-design` (not implemented)
```

with:

```text
`more-ideas-design` (approved 2026-10-20, implemented on `feat/aug-dim-ideas`; section 8 holds the findings made while planning)
```

10. Replace:

```text
`practice-triad-marking`, `triad-explorer`. Each ends
```

with:

```text
`practice-triad-marking`, `triad-explorer`, `aug-dim-ideas`. Each ends
```

11. Replace:

```text
3. Review and approve (or correct) the spec `2026-10-19-more-ideas-design.md`, section 4 (9 new augmented/diminished ideas and their Spanish wording). Then it needs a plan and execution.
```

with:

```text
3. Run `npm run dev`, open "Explorador de tonalidad" and check the 9 new augmented and diminished ideas against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md`, then answer questions 26-27 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
```

12. Replace:

```text
integrate the eight branches into `main`
```

with:

```text
integrate the nine branches into `main`
```

13. Replace:

```text
1. Plan and implement `feat/more-ideas` (spec exists; needs approval first).
```

with:

```text
1. Done: the augmented and diminished ideas are implemented on `feat/aug-dim-ideas`; only the owner's check is pending (A.3).
```

14. Replace:

```text
the exact-text check covers 7 of 31 idea reasons
```

with:

```text
the exact-text check covers 16 of 40 idea reasons
```

15. Replace:

```text
keep the plain names or show `F##dim7` / `C##dim7`?
```

with:

```text
keep the plain names or show `F##dim7` / `C##dim7`? The 9 new ideas add 13 more such cases in 7 keys (for example `#II°7` in F# major shows `Adim7` instead of `G##dim7`, and `#iv°7` in C# minor shows `Gdim7` instead of `F##dim7`).
```

16. Replace:

```text
the key explorer keeps its selection). Keep them in the app state instead?
```

with:

```text
the key explorer keeps its selection). Keep them in the app state instead?
26. Augmented ideas: the `IIIaug` reason says "y todo el acorde conduce hacia i", but `Caug` and `Am` share two notes (C and E); only the G# moves (to A). Keep the wording, or drop "todo"?
27. Passing diminished chords that sound identical: a diminished seventh repeats every 3 semitones, so in one key several ideas share exactly the same four pitches (C major: `#II°7` `D#dim7` = `#IV°7` `F#dim7`, and `#V°7` `G#dim7` = `vii°7` `Bdim7`; A minor: `#i°7` = `#III°7` and `#iv°7` = `#VI°7`). Only the spelling and the chord they lead to differ. Keep them as separate ideas, or add a note such as "suena igual que ..." to each reason?
```

17. Replace:

```text
`git switch feat/triad-explorer` and `git pull`; run `npm test` to confirm the baseline (27 files / 714 tests)
```

with:

```text
`git switch feat/aug-dim-ideas` and `git pull`; run `npm test` to confirm the baseline (27 files / 746 tests)
```

18. Replace:

```text
sigamos con la pendiente B.1 (ideas aumentadas/disminuidas)
```

with:

```text
sigamos con la pendiente B.2 (constructor de extensiones de acordes)
```

- [ ] **Step 2: Update the spec**

In `docs/superpowers/specs/2026-10-19-more-ideas-design.md` (LF line endings). The wording of section 4 stays untouched; only the status line changes and section 8 is appended.

1. Replace:

```text
Status: Draft for owner review. The Spanish wording and the musical content in section 4 need the owner's check.
```

with:

```text
Status: Approved by the owner on 2026-10-20 (the Spanish wording and the musical content of section 4). Implemented on `feat/aug-dim-ideas` by `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md`; section 8 records what planning found. The wording of section 4 was not changed.
```

2. Replace:

```text
3. Visual result not yet seen by anyone; five stacked branches are unmerged.
```

with:

```text
3. Visual result not yet seen by anyone; five stacked branches are unmerged.

## 8. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md` and checked by running the real `buildChord` and degree code in all 24 keys (480 ideas). No row, rule or Spanish text of sections 1 to 6 changes.

- **Confirmed.** The notes and the "tends to" of section 4 are correct in C major, A minor and all 24 keys; the counts of section 1 hold (23 and 17, so 40 ideas in all); chord tones keep letter-faithful spelling with at most two accidentals; in every key a passing diminished chord has its root a semitone below the root of the chord it leads to and each of its notes is at most a whole step from a note of that triad; the raised fifth of each new augmented chord rises a semitone into the chord it leads to.
- **Branch.** The work lives on `feat/aug-dim-ideas`, created from `feat/triad-explorer`; `feat/more-ideas` holds only this spec.
- **Fallback roots are common.** Section 5 presents the double-sharp fallback as existing behaviour. The new ideas add 13 more fallback roots in 7 keys (E, B and F# major; F#, C#, G# and D# minor): `#II°7` in F# major is `Adim7` (not `G##dim7`) and `#iv°7` in C# minor is `Gdim7` (not `F##dim7`). Open owner question 1 now covers 16 roots, not 3.
- **Identical sounds.** A diminished seventh repeats every three semitones, so several dim7 ideas of one key contain the same four pitches: in C major `#II°7` (`D#dim7`) and `#IV°7` (`F#dim7`) are the same chord, as are `#V°7` (`G#dim7`) and the existing `vii°7` (`Bdim7`); in A minor `#i°7` equals `#III°7` and `#iv°7` equals `#VI°7`. They differ only in spelling and in the chord they lead to, which the reasons say. Not an error; STATUS question 27 asks whether to add a note.
- **One overstatement.** The `IIIaug` reason says "y todo el acorde conduce hacia i", but `Caug` and `Am` share C and E; only G# moves (to A). Left as approved (STATUS question 26).
- **Baseline.** STATUS gave 714 tests; the suite had 720 after the gold star change on the root position tag. STATUS is corrected.
```

- [ ] **Step 3: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row per task, using the real commit hash from `git log --oneline -3`:

```text
| 2026-10-20 | Task 1 | done (<hash>) | nine ideas in harmony.ts, tests for lists, counts, invariants and the English guard; suite 27 files / 746 tests |
| 2026-10-20 | Task 2 | done (this commit) | STATUS.md, spec status and section 8; owner acceptance pending |
```

- [ ] **Step 4: Full verification**

Run: `npm test` (expected: 27 files, 746 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (only the three docs files modified).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-19-more-ideas-design.md docs/superpowers/plans/2026-10-20-aug-dim-ideas.md
git commit -m "docs: record augmented and diminished ideas state and owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. `npm run dev`, open "Explorador de tonalidad", C mayor. Click `Grado I`: five ideas, the last one `Iaug` `Caug` with "Tiende a: IV"; choose it and the fretboard shows `C`, `E`, `G#` (the `C` in orange). Click `Grado ii`: the last idea is `#II°7` `D#dim7`, "Tiende a: iii". `Grado IV`: last idea `#IV°7` `F#dim7`, "Tiende a: V". `Grado V`: five ideas, the last one `#V°7` `G#dim7`, "Tiende a: vi".
2. Choose A menor. `Grado i`: `Am7`, `Am6`, `#i°7` `A#dim7` ("Tiende a: ii°"). `Grado III`: four ideas ending with `IIIaug` `Caug` ("Tiende a: i") and `#III°7` `C#dim7` ("Tiende a: iv"). `Grado iv`: `#iv°7` `D#dim7` ("Tiende a: v"). `Grado VI`: `#VI°7` `F#dim7` ("Tiende a: VII").
3. Choose F# mayor and click `Grado ii`: the new idea shows `Adim7` (with `Eb` and `Gb` among its notes), not `G##dim7`. Is the plain name acceptable? (STATUS question 1, now 16 roots.)
4. Read the nine new reasons aloud: any typo, any word that sounds regional or like voseo, any sentence that reads badly? Check each reason and "tiende a" against your course (STATUS question 4).
5. Compare ideas that sound the same (C mayor: `D#dim7` and `F#dim7`; `G#dim7` and `Bdim7`). Would a note such as "suena igual que ..." help, or is it clutter? (STATUS question 27.) Also decide on the `IIIaug` wording (STATUS question 26).

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-20 | Plan | written | Baseline on feat/aug-dim-ideas: 27 test files, 720 tests passing |
| 2026-10-20 | Task 1 | done (8346fb7) | nine ideas in harmony.ts, tests for lists, counts, invariants and the English guard; suite 27 files / 746 tests |
| 2026-10-20 | Task 2 | done (this commit) | STATUS.md, spec status and section 8; owner acceptance pending |

### Rulings made during planning

- **Two tasks, not three.** The data change breaks the tests that count and list ideas in three files at once (the C major and A minor tables, the degree V list, the sweeps' 19 and 12), so the engine rows and every test they touch must land in one commit to keep the suite green; there is no user-visible change beyond data, so no separate UI task exists. Documentation is the second task. Cost if wrong: none (a split would leave the suite red between commits).
- **Musical invariants are tests, not just tables.** Beyond the C major and A minor tables, three loops over the 24 keys check the "tends to" numerals, the semitone relation and stepwise motion of the passing chords, and the rising fifth of the augmented chords. Cost if wrong: three tests to delete.
- **Spec wording untouched.** The nine Spanish reasons are copied exactly; the two wording and sound-alike observations go to the owner as questions 26 and 27 in `STATUS.md`. Cost if wrong: one string each.
- **Fallback roots unchanged.** The plain-name fallback (`Adim7` for `G##dim7`) stays; it is the owner's open question 1, now covering 16 roots.
- **Hard-key sweep.** One extra English-guard test clicks all 40 ideas in F# major and D# minor, the keys where most roots fall back. Cost if wrong: one test.

### Questions for the owner

1. Plain names for roots that need a double sharp (`Adim7` instead of `G##dim7`): keep, or show the strict spelling? 16 roots now. (STATUS 1)
2. Check the nine reasons and their "tiende a" against your course. (STATUS 4)
3. Reword the `IIIaug` reason ("y todo el acorde conduce hacia i" while only the G# moves)? (STATUS 26)
4. Several diminished seventh ideas of one key sound identical (for example `D#dim7` and `F#dim7` in C mayor). Add a "suena igual que ..." note, or leave as is? (STATUS 27)

### Deferred minors (not planned)

- The idea list of a degree is now up to five buttons with a paragraph each and no grouping by family (extension, borrowed, dominant, diminished); if more ideas are added, group them.
- `AUG_DIM_IDEAS` in `harmony.test.ts` repeats the ids and labels that `harmony.ts` also holds; this is deliberate (an independent oracle), but a change must be made in both.
- The "every note at most a whole step from the target triad" check is a necessary condition for stepwise motion, not a voice-leading proof.
- Tests detect the idea kind with `label.includes('°7')` / `'aug'`; the labels are pinned exactly in the same tests, so a relabel fails loudly (optional: add the quality to the `AUG_DIM_IDEAS` tuples).
- The invariants test name says "adds the nine ideas" but it also checks the target numeral; split it for readability.
- The exact-text table now covers 16 of 40 reasons; the other 24 rely on the English guard and the one-time script check.
