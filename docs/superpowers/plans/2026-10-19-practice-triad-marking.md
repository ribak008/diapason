# Practice Triad Marking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** After "Mostrar respuesta", keep drawing every chord note and additionally mark with a pink ring the one closed triad on three adjacent strings that matches the prompt (root position `R-3-5`, first inversion `3-5-R`, second inversion `5-R-3`, from the lowest string up, spanning at most 5 frets counted inclusively), and stop generating prompts for which no such triad exists.

**Architecture:** A pure `triadVoicing(prompt)` in `src/core/practice.ts` returns the three `{ string, fret }` positions (or `undefined`) and rejects any combination wider than `MAX_TRIAD_SPAN = 4` frets; `isPlayable` becomes "a voicing exists", so `generatePrompt` is unchanged. `HighlightedPosition` gains an optional `marked`, `Fretboard` draws a `.note-ring` circle for marked highlights, and `PracticePanel` marks the voicing positions and adds one legend line.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-practice-triad-marking-design.md` (amends `docs/superpowers/specs/2026-10-19-practice-design.md`). Read `docs/superpowers/STATUS.md` for conventions and process.

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root. Work branch: `feat/practice-triad-marking` (based on `feat/practice`). Do not switch branches.
- Baseline before this plan: **25 test files / 599 tests passing**, `npx tsc --noEmit` clean, `npm run build` ok. Expected totals after each task: Task 1 = 638, Task 2 = 641, Task 3 = 649 tests (still 25 files).
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** Text a person sees is neutral Spanish, copied character for character from this plan. The only new visible string is the legend `Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).` (the three numbers vary).
- Core string index stays 0 = lowest string (see `src/core/tuning.ts`); the number shown to people is `6 - stringIndex` (string 1 = thinnest). `triadVoicing` returns core indexes.
- Closed triads live on adjacent strings; inversions are named by the BOTTOM note: root position `R-3-5`, first `3-5-R`, second `5-R-3` (with `b3`, `b5`, `#5` as the quality requires). Tone order from the lowest string up, as indexes into `chord.tones` (`[root, third, fifth]`): root `[0,1,2]`, first `[1,2,0]`, second `[2,0,1]`.
- The prompt's string and fret still fix the position of the chord ROOT. Candidate frets for the other two tones: `0..MAX_BASS_FRET` (12), matched by pitch class (never by note name). Valid = pitch strictly increases from the lowest string to the highest AND the span (max fret minus min fret, an open string counts as fret 0) is at most `MAX_TRIAD_SPAN = 4` (5 frets counted inclusively, the widest shape in the owner's course, for example a diminished triad on string 6 covering frets 5, 3, 1). No valid combination -> `undefined`. Choose the smallest span; ties go to the lower highest fret, then the lower lowest fret.
- The ring is drawn on top of the existing dot and under the label; dots, labels and the root colour do not change. New colour token `--mark` (pink). Nothing is marked before the answer is revealed. The key explorer and other tabs are not touched.
- Strict TDD: write the failing test, see it fail for the expected reason, implement, see it pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`. DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)` (already true in the files edited here).
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution**. Avoid bulk `sed` rewrites of test files.
- Scratch scripts go in the session scratchpad, never inside the project.

## Review Focus

The failure modes the spec implies that are most likely to bite, most likely first. Each one has a pinning test in the task named at the end of its line.

1. **Open strings and fret 0 in the span and pitch computation.** An open string counts as fret 0, so shapes that mix an open string with a high fret (E major root position on the open low E is `0 / 11 / 9`, span 11) are over the cap and rejected, while the open G major shape `3 / 2 / 0` (span 3) is kept; pitch ordering must use absolute pitch (`noteAt(...).pitch`), not the fret number. (Task 1: "counts an open string as fret 0", "rejects the wide voicing", the exhaustive invariant test.)
2. **Fret 12 and the span cap.** Frets 0 and 12 are the same pitch class on a string; both are candidates, and the cap decides between them. Fret 12 is chosen in 19 of the 623 voicings (for example D string fret 10, major, first inversion: bass E must be fret 12, because fret 0 would span 10). The tie-break (lower highest fret, then lower lowest fret) stays in the code per the spec, but every span tie in the sweep was between over-cap voicings, so under the cap it is never exercised and has no test. (Task 1: "considers fret 12", "caps the span".)
3. **Enharmonic spelling versus pitch-class matching.** Tones such as `E#` in `C#(b5)` or `Ab`/`G#` must match by `ChordTone.pitchClass`; comparing note names would make those chords unplayable. The spec's own worked example says `C#`, but the app spells that root `Db` (`rootNameFor`); positions are identical. (Task 1: "matches tones by pitch class".)
4. **Ring styling and overlap.** `.fretboard .note-dot circle { fill: var(--dot) }` would fill the ring too, because a ring is a `circle` inside `.note-dot`; the ring rule must come AFTER the dot rules with at least equal specificity. jsdom does not compute the cascade, so no unit test can catch it: Task 2 has a build-output check and the owner checks it by eye. Adjacent strings are 30 units apart and the ring's outer radius is 15.25, so two rings at the same fret just touch; that is intended. (Task 2.)
5. **`generatePrompt` still terminates and still honours the enabled settings.** Fewer prompts are playable now (623 of 1080 instead of 950), and a constant random source on the highest string used to land on a prompt that no longer exists (the old "near 1" test). The deterministic scan covers all 72 positions of the drawn quality and inversion, and every quality/inversion has at least 34 playable positions (every one of the 60 quality x inversion x string-set cells keeps at least 8), so a different prompt always exists. (Task 1: "never returns a prompt without a voicing", the rewritten "near 1" test.)

### Sweep results (computed from the exact algorithm of Task 1, over every string 0-5, fret 0-11, quality and inversion)

Playable prompts out of 72 per cell, with the span cap (the implementer should get the same numbers; the pinned test in Task 1 asserts them):

| Quality | Root position | First inversion | Second inversion |
|---|---|---|---|
| maj | 38 | 45 | 45 |
| min | 38 | 47 | 41 |
| dim | 34 | 43 | 41 |
| aug | 42 | 46 | 45 |
| majb5 | 34 | 41 | 43 |

- Total 623 playable prompts out of 1080 (950 before this change; 696 without the span cap).
- String ranges confirmed (core indexes): root position only on indexes 0-3 (strings 6-3), first inversion only on 2-5 (strings 4-1), second inversion only on 1-4 (strings 5-2). These ranges are necessary, not sufficient: inside them some prompts have no valid voicing (rising pitch fails for a few open-string roots, and the span cap rejects the rest). The spec states the ranges as a consequence and says "can still be rejected"; no contradiction.
- Every returned voicing satisfied, in the sweep: three adjacent strings, strictly increasing absolute pitch, the right chord tone on each string, the bass tone lowest, root at the prompted string and fret, frets within 0-12, span at most 4. Zero violations.
- Span of the uncapped minimal voicing was bimodal: 0 -> 24, 1 -> 215, 2 -> 250, 3 -> 102, 4 -> 32, then 9 -> 9, 10 -> 37, 11 -> 27 (nothing between 5 and 8). The cap of 4 therefore removes exactly the 73 wide voicings (all with the root on fret 0, 1, 2, 3 or 11); any cap from 4 to 8 gives the same 623.
- Every quality x inversion x string-set cell (60) keeps at least 8 of its 12 prompts; the smallest are dim and majb5 root position on strings 6-5-4 and 5-4-3 (8 each).
- Not adopted: counting an open string as outside the span would give 649 playable prompts; allowing frets up to 15 would give 629. Both are possible follow-ups.
- Spec worked example verified: root on core string 3 fret 6, major, root position gives string 3 fret 6, string 4 fret 6, string 5 fret 4 (guitarist strings 3, 2, 1; span 2).

---

## File Structure

| File | Change |
|---|---|
| `src/core/practice.ts` | add `triadVoicing`; `isPlayable` becomes "voicing exists"; comment updates |
| `src/core/practice.test.ts` | update the tests that assumed "root position is always playable"; add `triadVoicing` tests |
| `src/ui/highlights.ts` | `HighlightedPosition.marked?: boolean` |
| `src/ui/Fretboard.tsx`, `src/ui/Fretboard.test.tsx` | draw `.note-ring` for marked highlights |
| `src/app/styles.css` | `--mark` token, `.note-ring`, `.answer-mark` |
| `src/ui/practiceText.ts`, `src/ui/practiceText.test.ts` | `markLegend` |
| `src/ui/PracticePanel.tsx`, `src/ui/PracticePanel.test.tsx` | mark the voicing, legend line |
| `src/app/spanish.test.tsx` | add the legend to the Spanish self-check list |
| `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-19-practice-design.md` | Task 4 documentation |

---

### Task 1: Core `triadVoicing` and the new `isPlayable`

**Files:**
- Modify: `src/core/practice.ts`
- Test: `src/core/practice.test.ts`

**Interfaces:**
- Consumes (existing): `PracticePrompt` (`stringIndex`, `fret`, `inversion`, ...), `answerFor(prompt)` returning `{ chord: { tones: ChordTone[] }, bass }`, `noteAt(string, fret)` returning `{ pitchClass, pitch }`, `FretPosition = { string: number; fret: number }` from `./fretboard`, `MAX_BASS_FRET = 12`, `STRING_COUNT` (module constant, 6).
- Produces: `export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined` (core string indexes, ordered lowest string to highest) `export const MAX_TRIAD_SPAN = 4`, and `isPlayable(prompt)` with the same signature as before. Tasks 2 and 3 rely on `triadVoicing`.

- [ ] **Step 1: Update the old tests and add the new ones**

In `src/core/practice.test.ts`:

(a) Add `MAX_TRIAD_SPAN` to the import from `./practice` (after `MAX_PRACTICE_FRET,`) and `triadVoicing` (after `rootNameFor,`):

```ts
  MAX_PRACTICE_FRET,
  MAX_TRIAD_SPAN,
  PRACTICE_INVERSIONS,
```

and

```ts
  rootNameFor,
  triadVoicing,
} from './practice';
```

(b) Replace the test `stays inside strings 1-6 and frets 0-11 even for random values near 1` (a second inversion rooted on the highest string no longer exists, so the test uses first inversion) with:

```ts
  it('stays inside strings 1-6 and frets 0-11 even for random values near 1', () => {
    // Only first inversion keeps the highest string playable: a second inversion rooted there has no voicing.
    const settings = { qualities: PRACTICE_QUALITIES, inversions: ['first'] } as const;
    const prompt = generatePrompt(settings, sequence([0.9999999, 0.9999999, 0.9999999, 0.9999999]));
    expect(prompt.stringNumber).toBe(1);
    expect(prompt.fret).toBe(MAX_PRACTICE_FRET);
    expect(MAX_PRACTICE_FRET).toBe(11);
    expect(prompt.quality).toBe('majb5');
    expect(prompt.inversion).toBe('first');
  });
```

(c) Replace the first `it.each` of `describe('isPlayable')` (the four-row table) and the test `is always true for root position` with the following. Keep the existing test `keeps at least 20 of the 72 positions playable for every quality and inversion` exactly as it is (it still passes). The whole `describe('isPlayable', ...)` block now starts like this:

```ts
describe('isPlayable', () => {
  it.each([
    [0, 5, 'maj', 'first', false], // first inversion needs two higher strings AND one lower: the set would start below string 6
    [1, 0, 'maj', 'first', false], // same reason, rooted on string 5
    [1, 5, 'maj', 'second', true], // bass A on string 6, root D on string 5, F# on string 4
    [1, 0, 'maj', 'second', false], // the only rising voicing spans 11 frets, over the cap
    [0, 0, 'maj', 'root', false], // E major from the open low E needs frets 0, 11, 9
    [4, 3, 'dim', 'first', true], // set F, Ab, D on strings 4, 3 and 2
    [5, 0, 'maj', 'root', false], // root position needs two higher strings
    [4, 2, 'min', 'root', false],
    [5, 7, 'aug', 'second', false], // second inversion needs one higher string
    [0, 0, 'maj', 'second', false], // second inversion needs one lower string
    [3, 6, 'maj', 'root', true], // the worked example of the spec
  ] as const)('buildPrompt(%i, %i, %s, %s) -> %s', (string, fret, quality, inversion, expected) => {
    expect(isPlayable(buildPrompt(string, fret, quality, inversion))).toBe(expected);
  });

  it('equals "a voicing exists" for every string, fret, quality and inversion', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildPrompt(stringIndex, fret, quality, inversion);
            expect(isPlayable(prompt)).toBe(triadVoicing(prompt) !== undefined);
          }
        }
      }
    }
  });

  it('never accepts root position with the root on strings 2 and 1 (indexes 4 and 5)', () => {
    for (let stringIndex = 4; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          expect(isPlayable(buildPrompt(stringIndex, fret, quality, 'root')), `${quality} ${stringIndex} ${fret}`).toBe(false);
        }
      }
    }
  });

```

(d) Append these two blocks at the end of the file (after the `rootNameFor` describe):

```ts
describe('triadVoicing', () => {
  // Tone indexes (into chord.tones = [root, third, fifth]) from the lowest string to the highest.
  const TONE_ORDER: Record<PracticeInversion, readonly number[]> = {
    root: [0, 1, 2],
    first: [1, 2, 0],
    second: [2, 0, 1],
  };
  const pos = (string: number, fret: number) => ({ string, fret });

  it('finds the spec example: root position with the root on string 3 (index 3) fret 6', () => {
    // That pitch class is C#/Db; the app spells the root Db, which does not change the positions.
    expect(triadVoicing(buildPrompt(3, 6, 'maj', 'root'))).toEqual([pos(3, 6), pos(4, 6), pos(5, 4)]);
  });

  it.each([
    ['maj', 'root', [pos(1, 5), pos(2, 4), pos(3, 2)]], // D F# A
    ['maj', 'second', [pos(0, 5), pos(1, 5), pos(2, 4)]], // A D F#
    ['min', 'root', [pos(1, 5), pos(2, 3), pos(3, 2)]], // D F A
    ['min', 'second', [pos(0, 5), pos(1, 5), pos(2, 3)]], // A D F
    ['dim', 'root', [pos(1, 5), pos(2, 3), pos(3, 1)]], // D F Ab
    ['dim', 'second', [pos(0, 4), pos(1, 5), pos(2, 3)]], // Ab D F
    ['aug', 'root', [pos(1, 5), pos(2, 4), pos(3, 3)]], // D F# A#
    ['aug', 'second', [pos(0, 6), pos(1, 5), pos(2, 4)]], // A# D F#
    ['majb5', 'root', [pos(1, 5), pos(2, 4), pos(3, 1)]], // D F# Ab
    ['majb5', 'second', [pos(0, 4), pos(1, 5), pos(2, 4)]], // Ab D F#
  ] as const)('voices D %s (%s) with the root on string 5, fret 5', (quality, inversion, expected) => {
    expect(triadVoicing(buildPrompt(1, 5, quality, inversion))).toEqual(expected);
  });

  it.each([
    ['maj', [pos(1, 9), pos(2, 7), pos(3, 7)]], // F# A D
    ['min', [pos(1, 8), pos(2, 7), pos(3, 7)]], // F A D
    ['dim', [pos(1, 8), pos(2, 6), pos(3, 7)]], // F Ab D
    ['aug', [pos(1, 9), pos(2, 8), pos(3, 7)]], // F# A# D
    ['majb5', [pos(1, 9), pos(2, 6), pos(3, 7)]], // F# Ab D
  ] as const)('voices D %s in first inversion with the root on string 3, fret 7', (quality, expected) => {
    expect(triadVoicing(buildPrompt(3, 7, quality, 'first'))).toEqual(expected);
  });

  it('matches tones by pitch class, so a double-accidental spelling (E# in C#(b5)) still resolves', () => {
    const prompt = buildPrompt(1, 4, 'majb5', 'second'); // C#(b5): C# E# G, G in the bass
    expect(answerFor(prompt).chord.tones.map((t) => t.note)).toEqual(['C#', 'E#', 'G']);
    expect(triadVoicing(prompt)).toEqual([pos(0, 3), pos(1, 4), pos(2, 3)]); // G, C#, E# (sounds as F)
  });

  it('counts an open string as fret 0 when it keeps the span small (G major open shape)', () => {
    expect(triadVoicing(buildPrompt(0, 3, 'maj', 'root'))).toEqual([pos(0, 3), pos(1, 2), pos(2, 0)]);
  });

  it('considers fret 12 for the non-root strings', () => {
    // The third on the low E string is fret 0 (span 10) or fret 12 (span 2).
    expect(triadVoicing(buildPrompt(2, 10, 'maj', 'first'))).toEqual([pos(0, 12), pos(1, 10), pos(2, 10)]);
  });

  it('caps the span at four frets (five counted inclusively)', () => {
    expect(MAX_TRIAD_SPAN).toBe(4);
    // D diminished and D(b5) root position span exactly 4 (frets 5, 3, 1) and are kept.
    expect(triadVoicing(buildPrompt(1, 5, 'dim', 'root'))).toEqual([pos(1, 5), pos(2, 3), pos(3, 1)]);
    expect(triadVoicing(buildPrompt(1, 5, 'majb5', 'root'))).toEqual([pos(1, 5), pos(2, 4), pos(3, 1)]);
  });

  it.each([
    [0, 0, 'maj', 'root'], // E major from the open low E: 0 / 11 / 9
    [2, 1, 'maj', 'root'], // 1 / 0 / 11
    [1, 0, 'maj', 'second'], // 0 / 0 / 11
  ] as const)('rejects the wide voicing of buildPrompt(%i, %i, %s, %s)', (string, fret, quality, inversion) => {
    expect(triadVoicing(buildPrompt(string, fret, quality, inversion))).toBeUndefined();
  });

  it('returns undefined when the string set does not fit on the neck', () => {
    const noVoicing = (stringNumber: number, fret: number, quality: PracticeQuality, inversion: PracticeInversion) =>
      triadVoicing(buildPrompt(6 - stringNumber, fret, quality, inversion));
    for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const stringNumber of [1, 2]) expect(noVoicing(stringNumber, fret, quality, 'root')).toBeUndefined();
        for (const stringNumber of [5, 6]) expect(noVoicing(stringNumber, fret, quality, 'first')).toBeUndefined();
        for (const stringNumber of [1, 6]) expect(noVoicing(stringNumber, fret, quality, 'second')).toBeUndefined();
      }
    }
  });

  it('returns a closed triad whenever one exists: adjacent strings, rising pitch, right tones, root in place, span within the cap', () => {
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const prompt = buildPrompt(stringIndex, fret, quality, inversion);
            const voicing = triadVoicing(prompt);
            if (!voicing) continue;
            const where = `${quality} ${inversion} string index ${stringIndex} fret ${fret}`;
            const { chord, bass } = answerFor(prompt);
            expect(voicing, where).toHaveLength(3);
            const frets = voicing.map((p) => p.fret);
            expect(Math.max(...frets) - Math.min(...frets), where).toBeLessThanOrEqual(MAX_TRIAD_SPAN);
            const notes = voicing.map((p) => noteAt(p.string, p.fret));
            voicing.forEach((p, slot) => {
              expect(p.fret, where).toBeGreaterThanOrEqual(0);
              expect(p.fret, where).toBeLessThanOrEqual(MAX_BASS_FRET);
              const tone = chord.tones[TONE_ORDER[inversion][slot] as number];
              expect(notes[slot]?.pitchClass, where).toBe(tone?.pitchClass);
              if (slot > 0) {
                expect(p.string, where).toBe((voicing[slot - 1]?.string as number) + 1);
                expect(notes[slot]?.pitch as number, where).toBeGreaterThan(notes[slot - 1]?.pitch as number);
              }
            });
            expect(notes[0]?.pitchClass, where).toBe(bass.pitchClass);
            expect(voicing.filter((p) => p.string === stringIndex), where).toEqual([{ string: stringIndex, fret }]);
          }
        }
      }
    }
  });

  // Pins how many of the 72 prompts per quality and inversion have a voicing, so a rule change is noticed.
  it.each([
    ['maj', 38, 45, 45],
    ['min', 38, 47, 41],
    ['dim', 34, 43, 41],
    ['aug', 42, 46, 45],
    ['majb5', 34, 41, 43],
  ] as const)('%s has %i / %i / %i playable prompts (root, first, second)', (quality, root, first, second) => {
    const count = (inversion: PracticeInversion) => {
      let playable = 0;
      for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
        for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
          if (isPlayable(buildPrompt(stringIndex, fret, quality, inversion))) playable++;
        }
      }
      return playable;
    };
    expect([count('root'), count('first'), count('second')]).toEqual([root, first, second]);
  });
});

describe('generatePrompt and voicings', () => {
  it('never returns a prompt without a voicing, with fixed and constant random sources', () => {
    for (const r of [0, 0.1, 0.5, 0.9, 0.9999999]) {
      const prompt = generatePrompt(DEFAULT_SETTINGS, () => r);
      expect(triadVoicing(prompt), `constant ${r}`).toBeDefined();
      const other = generatePrompt(DEFAULT_SETTINGS, () => r, prompt);
      expect(triadVoicing(other), `constant ${r}, second`).toBeDefined();
    }
    for (const quality of PRACTICE_QUALITIES) {
      for (const inversion of PRACTICE_INVERSIONS) {
        const settings = { qualities: [quality], inversions: [inversion] } as const;
        for (const r of [0, 0.5, 0.9999999]) {
          const first = generatePrompt(settings, () => r);
          expect(triadVoicing(first), `${quality} ${inversion} ${r}`).toBeDefined();
          expect(triadVoicing(generatePrompt(settings, () => r, first)), `${quality} ${inversion} ${r}, second`).toBeDefined();
        }
      }
    }
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/core/practice.test.ts`
Expected: FAIL. `triadVoicing` is not exported, so the `triadVoicing` tests and the "equals a voicing exists" test fail (`triadVoicing is not a function`); `buildPrompt(1, 0, maj, second) -> false`, `buildPrompt(0, 0, maj, root) -> false`, `buildPrompt(5, 0, maj, root) -> false`, `buildPrompt(4, 2, min, root) -> false`, `buildPrompt(5, 7, aug, second) -> false` and "never accepts root position with the root on strings 2 and 1..." fail because `isPlayable` still returns true for root position and ignores the span; the pinned-count tests fail too.

- [ ] **Step 3: Implement**

In `src/core/practice.ts`:

(a) Change the fretboard import:

```ts
import { FretPosition, noteAt } from './fretboard';
```

(b) Change the comment above `MAX_BASS_FRET`:

```ts
/** Highest fret considered for any note of a voicing. */
export const MAX_BASS_FRET = 12;
```

(c) Replace this whole block (docblock and function):

```ts
/**
 * A prompt is playable when, for an inversion, the bass tone can sound LOWER than the prompted root
 * on another string (frets 0-12). Root position is always playable (a lower doubled root can be added).
 */
export function isPlayable(prompt: PracticePrompt): boolean {
  if (prompt.inversion === 'root') return true;
  const rootPitch = noteAt(prompt.stringIndex, prompt.fret).pitch;
  const bassPitchClass = answerFor(prompt).bass.pitchClass;
  for (let string = 0; string < STRING_COUNT; string++) {
    if (string === prompt.stringIndex) continue;
    for (let fret = 0; fret <= MAX_BASS_FRET; fret++) {
      const note = noteAt(string, fret);
      if (note.pitchClass === bassPitchClass && note.pitch < rootPitch) return true;
    }
  }
  return false;
}
```

with:

```ts
/** Widest hand position accepted for a triad: the highest fret minus the lowest (an open string counts as fret 0), i.e. 5 frets counted inclusively. */
export const MAX_TRIAD_SPAN = 4;

/** Tone indexes (into `chord.tones` = [root, third, fifth]) from the lowest string to the highest, per inversion. */
const VOICING_ORDER: Readonly<Record<PracticeInversion, readonly number[]>> = {
  root: [0, 1, 2],
  first: [1, 2, 0],
  second: [2, 0, 1],
};

interface VoicingCandidate {
  readonly frets: readonly number[];
  readonly span: number;
  readonly highest: number;
  readonly lowest: number;
}

/** Smaller span wins; ties go to the lower highest fret, then the lower lowest fret. */
function isBetter(candidate: VoicingCandidate, best: VoicingCandidate): boolean {
  if (candidate.span !== best.span) return candidate.span < best.span;
  if (candidate.highest !== best.highest) return candidate.highest < best.highest;
  return candidate.lowest < best.lowest;
}

/**
 * The closed triad on three adjacent strings that matches the prompt: the prompted root stays where it is and
 * the other two tones go on the neighbouring strings so that the bass tone of the inversion is the lowest note.
 * A combination is valid when the pitch rises from string to string and its span is at most MAX_TRIAD_SPAN.
 * Positions are ordered from the lowest string to the highest. `undefined` when the string set does not fit on
 * the neck or no combination within frets 0-12 is valid.
 */
export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined {
  const order = VOICING_ORDER[prompt.inversion];
  const tones = answerFor(prompt).chord.tones;
  const rootSlot = order.indexOf(0);
  const lowestString = prompt.stringIndex - rootSlot;
  if (lowestString < 0 || lowestString + order.length > STRING_COUNT) return undefined;

  const fretsPerSlot = order.map((toneIndex, slot): number[] => {
    if (slot === rootSlot) return [prompt.fret];
    const pitchClass = (tones[toneIndex] as ChordTone).pitchClass;
    const frets: number[] = [];
    for (let fret = 0; fret <= MAX_BASS_FRET; fret++) {
      if (noteAt(lowestString + slot, fret).pitchClass === pitchClass) frets.push(fret);
    }
    return frets;
  });

  let best: VoicingCandidate | undefined;
  for (const low of fretsPerSlot[0] as number[]) {
    for (const middle of fretsPerSlot[1] as number[]) {
      for (const high of fretsPerSlot[2] as number[]) {
        const frets = [low, middle, high];
        const pitches = frets.map((fret, slot) => noteAt(lowestString + slot, fret).pitch);
        if (!pitches.every((pitch, slot) => slot === 0 || pitch > (pitches[slot - 1] as number))) continue;
        const highest = Math.max(...frets);
        const lowest = Math.min(...frets);
        if (highest - lowest > MAX_TRIAD_SPAN) continue;
        const candidate = { frets, span: highest - lowest, highest, lowest };
        if (!best || isBetter(candidate, best)) best = candidate;
      }
    }
  }
  return best?.frets.map((fret, slot) => ({ string: lowestString + slot, fret }));
}

/** A prompt is playable when a closed triad on three adjacent strings matches it (see `triadVoicing`). */
export function isPlayable(prompt: PracticePrompt): boolean {
  return triadVoicing(prompt) !== undefined;
}
```

(`answerFor` is declared further down in the file; function declarations are hoisted, and `triadVoicing` only runs after the module has loaded.)

(d) In the docblock of `generatePrompt`, change the first sentence from `A random prompt from the enabled pools that can be played and differs from \`previous\`.` to `A random prompt from the enabled pools that has a triad voicing and differs from \`previous\`.` Do not change the function body.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/core/practice.test.ts`
Expected: PASS (93 tests in this file).

Then run: `npx tsc --noEmit` (expected: no output) and `npm test` (expected: 25 files, 638 tests pass).

- [ ] **Step 5: Commit**

```bash
git add src/core/practice.ts src/core/practice.test.ts
git commit -m "feat: add triad voicing and require one for every practice prompt"
```

---

### Task 2: `marked` highlights, the ring and the `--mark` colour

**Files:**
- Modify: `src/ui/highlights.ts`, `src/ui/Fretboard.tsx`, `src/app/styles.css`
- Test: `src/ui/Fretboard.test.tsx`

**Interfaces:**
- Consumes: `HighlightedPosition` (`string`, `fret`, `label`, `role`), `Fretboard` props, `DOT_RADIUS = 12` (module constant in `Fretboard.tsx`).
- Produces: `HighlightedPosition.marked?: boolean`; `Fretboard` renders `<circle className="note-ring" cx cy r>` inside the highlight's `<g className="note-dot ...">`, between the dot circle and the `<text>` label, only when `marked` is true; CSS token `--mark`. Task 3 sets `marked: true`.

- [ ] **Step 1: Write the failing tests**

In `src/ui/Fretboard.test.tsx`, add these tests inside `describe('Fretboard', ...)`, after the last existing test (`numbers the strings the guitarist way...`):

```tsx
  it('draws a ring only on marked highlights and leaves dots and labels as they are', () => {
    const { container } = render(
      <Fretboard
        fretCount={12}
        highlights={[
          { string: 1, fret: 5, label: 'D', role: 'root', marked: true },
          { string: 2, fret: 7, label: 'A', role: 'other' },
          { string: 3, fret: 2, label: 'F#', role: 'other', marked: false },
        ]}
      />,
    );
    expect(container.querySelectorAll('.note-dot')).toHaveLength(3);
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent)).toEqual(['D', 'A', 'F#']);
    const rings = container.querySelectorAll('.note-ring');
    expect(rings).toHaveLength(1);
    expect(rings[0]?.parentElement?.classList.contains('root')).toBe(true);
  });

  it('centres the ring on its dot, with a larger radius, between the dot and the label', () => {
    const { container } = render(
      <Fretboard fretCount={12} highlights={[{ string: 4, fret: 0, label: 'B', role: 'other', marked: true }]} />,
    );
    const group = container.querySelector('.note-dot') as Element;
    const [dot, ring, label] = [...group.children];
    expect(dot?.tagName).toBe('circle');
    expect(dot?.classList.contains('note-ring')).toBe(false);
    expect(ring?.classList.contains('note-ring')).toBe(true);
    expect(label?.tagName).toBe('text');
    expect(ring?.getAttribute('cx')).toBe(dot?.getAttribute('cx'));
    expect(ring?.getAttribute('cy')).toBe(dot?.getAttribute('cy'));
    expect(Number(ring?.getAttribute('r'))).toBeGreaterThan(Number(dot?.getAttribute('r')));
  });

  it('draws no ring when no highlight is marked', () => {
    const { container } = render(
      <Fretboard fretCount={24} highlights={[{ string: 0, fret: 3, label: 'G', role: 'root' }]} />,
    );
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/Fretboard.test.tsx`
Expected: FAIL: "draws a ring only on marked highlights..." (expected 1 ring, got 0) and "centres the ring on its dot..." (the group has no ring child). The third new test and all older ones pass.

- [ ] **Step 3: Implement**

(a) `src/ui/highlights.ts`: add the optional field to the interface:

```ts
export interface HighlightedPosition {
  /** 0 = lowest string (see core/tuning.ts). */
  readonly string: number;
  readonly fret: number;
  readonly label: string;
  readonly role: HighlightRole;
  /** Drawn with a ring on top of the dot (the triad a practice prompt asks for). */
  readonly marked?: boolean;
}
```

(b) `src/ui/Fretboard.tsx`: add the radius constant under `DOT_RADIUS`:

```tsx
const DOT_RADIUS = 12;
const RING_RADIUS = DOT_RADIUS + 2;
```

and replace the highlights block with:

```tsx
      {highlights.map(({ string, fret, label, role, marked }) => (
        <g key={`dot-${string}-${fret}`} className={`note-dot ${role}`}>
          <circle cx={centerX(fret)} cy={y(string)} r={DOT_RADIUS} />
          {marked && <circle className="note-ring" cx={centerX(fret)} cy={y(string)} r={RING_RADIUS} />}
          <text x={centerX(fret)} y={y(string)}>
            {label}
          </text>
        </g>
      ))}
```

(c) `src/app/styles.css`: add the token to `:root` (after `--dot`):

```css
  --dot: #8ee0a1;
  --mark: #ff6fb5;
}
```

and add this rule block right after the line `.fretboard .note-dot.root circle { fill: var(--root); }` and before `.fretboard .note-dot text {`:

```css
/* Must stay after the dot rules: `.note-dot.root circle` has the same specificity, so the later rule keeps the ring unfilled. */
.fretboard .note-dot circle.note-ring,
.fretboard .note-dot.root circle.note-ring { fill: none; stroke: var(--mark); stroke-width: 2.5; }
```

- [ ] **Step 4: Run the tests and check the built CSS**

Run: `npx vitest run src/ui/Fretboard.test.tsx` (expected: PASS, 11 tests), `npx tsc --noEmit` (expected: no output), `npm test` (expected: 25 files, 641 tests pass).

Run: `npm run build`, then check the cascade order in the built CSS (the ring rule must appear after both dot rules):

```bash
node -e "const fs=require('fs');const f=fs.readdirSync('dist/assets').find(n=>n.endsWith('.css'));const c=fs.readFileSync('dist/assets/'+f,'utf8');const i=c.indexOf('note-dot.root circle{');const j=c.indexOf('note-ring');console.log(i>=0&&j>i?'ring rule after dot rules':'WRONG ORDER',i,j)"
```

Expected: `ring rule after dot rules` followed by two numbers. (`dist/` is gitignored.)

- [ ] **Step 5: Commit**

```bash
git add src/ui/highlights.ts src/ui/Fretboard.tsx src/ui/Fretboard.test.tsx src/app/styles.css
git commit -m "feat: draw a pink ring on marked fretboard highlights"
```

---

### Task 3: Mark the triad in `PracticePanel`, legend line, Spanish guard

**Files:**
- Modify: `src/ui/practiceText.ts`, `src/ui/PracticePanel.tsx`, `src/app/styles.css`
- Test: `src/ui/practiceText.test.ts`, `src/ui/PracticePanel.test.tsx`, `src/app/spanish.test.tsx`

**Interfaces:**
- Consumes: `triadVoicing(prompt)` (Task 1), `HighlightedPosition.marked` and the `.note-ring` rendering (Task 2), `computeChordHighlights(tones, mode, fretCount)`, `STANDARD_GUITAR` from `../core/tuning`.
- Produces: `export function markLegend(stringNumbers: readonly number[]): string` in `practiceText.ts`; a `<p className="answer-mark">` inside the "Respuesta" section; exactly the three voicing positions get `marked: true` after the reveal.

- [ ] **Step 1: Write the failing tests**

(a) `src/ui/practiceText.test.ts`: change the import line to

```ts
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, markLegend, promptBody, promptTitle } from './practiceText';
```

and append at the end of the file:

```ts
describe('markLegend', () => {
  it('names the three strings of the marked triad, lowest string first', () => {
    expect(markLegend([3, 2, 1])).toBe('Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).');
    expect(markLegend([6, 5, 4])).toBe('Círculo rosa: la tríada pedida (cuerdas 6, 5 y 4).');
  });
});
```

(b) `src/ui/PracticePanel.test.tsx`: add the import after `import { PracticePanel } from './PracticePanel';`

```tsx
import { noteCenterX, stringY } from './geometry';
```

and append at the end of the file (it reuses the file's existing `renderPanel`, `sequence`, `text`, `dotLabels` and `TWO_PROMPTS`):

```tsx
describe('PracticePanel triad marking', () => {
  const STRING_COUNT = 6;
  const BOARD_WIDTH = 1000; // mirrors Fretboard.tsx
  const BOARD_HEIGHT = 150;

  type Center = readonly [number, number];
  const byPosition = (a: Center, b: Center) => a[1] - b[1] || a[0] - b[0];
  const ringCenters = (container: HTMLElement): Center[] =>
    [...container.querySelectorAll('.note-ring')]
      .map((ring): Center => [Number(ring.getAttribute('cx')), Number(ring.getAttribute('cy'))])
      .sort(byPosition);
  const centersOf = (positions: readonly { string: number; fret: number }[], fretCount: number): Center[] =>
    positions
      .map(({ string, fret }): Center => [
        noteCenterX(fret, fretCount, BOARD_WIDTH),
        stringY(string, STRING_COUNT, BOARD_HEIGHT),
      ])
      .sort(byPosition);

  // First prompt: D major, root position, root on the A string fret 5 -> D (string 5, fret 5), F# (string 4, fret 4), A (string 3, fret 2).
  const FIRST_TRIAD = [
    { string: 1, fret: 5 },
    { string: 2, fret: 4 },
    { string: 3, fret: 2 },
  ];
  // Second prompt: D diminished, first inversion, root on the B string fret 3 -> F (string 4, fret 3), Ab (string 3, fret 1), D (string 2, fret 3).
  const SECOND_TRIAD = [
    { string: 2, fret: 3 },
    { string: 3, fret: 1 },
    { string: 4, fret: 3 },
  ];

  it('marks nothing before the answer is revealed', () => {
    const { container } = renderPanel();
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
    expect(container.querySelector('.answer-mark')).toBeNull();
  });

  it('rings exactly the three notes of the triad and keeps every chord note drawn', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 12));
    const ringed = [...container.querySelectorAll('.note-ring')].map((ring) => ring.parentElement?.textContent);
    expect(new Set(ringed)).toEqual(new Set(['D', 'F#', 'A']));
    expect(container.querySelectorAll('.note-dot').length).toBeGreaterThan(3);
    expect(dotLabels(container)).toEqual(new Set(['D', 'F#', 'A']));
    expect(dotLabels(container, '.note-dot.root text')).toEqual(new Set(['D']));
  });

  it('names the marked strings in the legend, lowest string first', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(text(container, '.practice-answer .answer-mark')).toBe(
      'Círculo rosa: la tríada pedida (cuerdas 5, 4 y 3).',
    );
  });

  it('marks the triad of the next prompt only after its own reveal', () => {
    const { container, getByRole } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
    expect(container.querySelector('.answer-mark')).toBeNull();
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(SECOND_TRIAD, 12));
    expect(text(container, '.answer-mark')).toBe('Círculo rosa: la tríada pedida (cuerdas 4, 3 y 2).');
  });

  it('marks the same notes whatever the label mode', () => {
    const { container, getByRole } = renderPanel(TWO_PROMPTS, 'intervals');
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 12));
  });

  it('places the rings on the 24-fret board too', () => {
    const { container, getByRole } = render(
      <PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />,
    );
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(ringCenters(container)).toEqual(centersOf(FIRST_TRIAD, 24));
  });
});
```

(c) `src/app/spanish.test.tsx`: in the `SPANISH` array, change the last entry

```ts
  'Ejercicio de práctica',
];
```

to

```ts
  'Ejercicio de práctica', 'Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).',
];
```

(The existing tests that scan the practice tab revealed, including the 60-prompt scan, already cover the legend text because it renders after the reveal.)

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/practiceText.test.ts src/ui/PracticePanel.test.tsx src/app/spanish.test.tsx`
Expected: FAIL: `markLegend is not a function`; the five rendering tests fail (no `.note-ring`, no `.answer-mark`); "marks nothing before the answer is revealed" and the Spanish tests pass.

- [ ] **Step 3: Implement**

(a) `src/ui/practiceText.ts`: append at the end of the file:

```ts
/** "Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1)."; string numbers in guitarist numbering, lowest string first. */
export function markLegend(stringNumbers: readonly number[]): string {
  const head = stringNumbers.slice(0, -1).join(', ');
  const last = stringNumbers[stringNumbers.length - 1];
  return `Círculo rosa: la tríada pedida (cuerdas ${head} y ${last}).`;
}
```

(b) `src/ui/PracticePanel.tsx`:

Replace the practice import block with (adds `triadVoicing`) and add the tuning import after it:

```tsx
import {
  DEFAULT_SETTINGS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticePrompt,
  PracticeSettings,
  answerFor,
  generatePrompt,
  triadVoicing,
} from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';
```

Change the practiceText import to:

```tsx
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, markLegend, promptBody, promptTitle } from './practiceText';
```

Add the constant above `export interface PracticePanelProps {`:

```tsx
const STRING_COUNT = STANDARD_GUITAR.strings.length;
```

Replace the `highlights` memo with:

```tsx
  const voicing = useMemo(() => triadVoicing(prompt), [prompt]);
  const highlights = useMemo(() => {
    if (!revealed) return [];
    const triad = voicing ?? [];
    return computeChordHighlights(answer.chord.tones, labelMode, fretCount).map((highlight) =>
      triad.some((p) => p.string === highlight.string && p.fret === highlight.fret)
        ? { ...highlight, marked: true }
        : highlight,
    );
  }, [revealed, answer, voicing, labelMode, fretCount]);
```

In the "Respuesta" section, add the legend right after the `ToneList` line:

```tsx
          <ToneList name={answer.chord.name} tones={answer.chord.tones} />
          {voicing && (
            <p className="answer-mark">{markLegend(voicing.map((p) => STRING_COUNT - p.string))}</p>
          )}
```

(c) `src/app/styles.css`: after the line `.answer-bass { margin: 4px 0 8px; color: var(--muted); }` add:

```css
.answer-mark { margin: 8px 0 0; color: var(--mark); }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/practiceText.test.ts src/ui/PracticePanel.test.tsx src/app/spanish.test.tsx` (expected: PASS), `npx tsc --noEmit` (expected: no output), `npm test` (expected: 25 files, 649 tests pass), `npm run build` (expected: `built in ...` with no errors).

- [ ] **Step 5: Commit**

```bash
git add src/ui/practiceText.ts src/ui/practiceText.test.ts src/ui/PracticePanel.tsx src/ui/PracticePanel.test.tsx src/app/spanish.test.tsx src/app/styles.css
git commit -m "feat: mark the requested triad on the practice answer with a legend"
```

---

### Task 4: Documentation and owner acceptance

**Files:**
- Modify: `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-19-practice-design.md`, `docs/superpowers/plans/2026-10-19-practice-triad-marking.md` (Progress log)

**Interfaces:**
- Consumes: the final suite numbers from Task 3 (25 files / 649 tests).
- Produces: an up-to-date handoff for the next session. No code.

- [ ] **Step 1: Update `docs/superpowers/STATUS.md`**

Apply these replacements (each `old` text occurs exactly once):

Line 3, old:

```
Written: 2026-10-19, on branch `feat/practice` (the top of the branch stack, so it contains everything built).
```

new:

```
Written: 2026-10-19; updated 2026-10-20 on branch `feat/practice-triad-marking` (the top of the branch stack, so it contains everything built).
```

Section 2, old:

```
Current state on `feat/practice` (verified 2026-10-19): 25 test files, 599 tests pass; `tsc` clean; build ok.
```

new:

```
Current state on `feat/practice-triad-marking`: 25 test files, 649 tests pass (`feat/practice` had 599); `tsc` clean; build ok.
```

Section 3, add a row after the `feat/practice` row (and keep the table header unchanged):

```
| 7 | `feat/practice-triad-marking` | (this branch) | Práctica answer marks, with a pink ring, the one closed triad on three adjacent strings that matches the prompt, plus a legend line; prompts with no such triad are no longer generated | 25 / 649 |
```

Section 3, old `merge in stack order (1 -> 6) into \`main\`` becomes `merge in stack order (1 -> 7) into \`main\``.

Section 4, old:

```
"Mostrar respuesta" shows the chord, tones, bass note and draws it;
```

new:

```
"Mostrar respuesta" shows the chord, tones, bass note and draws every chord note, with a pink ring on the three notes of the closed triad (adjacent strings) that matches the prompt and a legend naming its strings;
```

Section 5, old:

```
- Practice: free voicing; only playable prompts (an inversion needs a bass tone able to sound lower than the root on another string); frets 0-11;
```

new:

```
- Practice: the answer is a closed triad on three adjacent strings (inversion named by the bottom note); only prompts that have such a triad are generated (root position with the root on strings 6-3, first inversion 4-1, second inversion 5-2, and a valid voicing within frets 0-12 spanning at most 5 frets counted inclusively, `MAX_TRIAD_SPAN = 4`), which supersedes the earlier "free voicing" rule; 623 of the 1080 candidate prompts are playable; frets 0-11;
```

Section 7, in the specs line change `\`practice-design\` (section 10 holds the final-review amendments)` to `\`practice-design\` (section 10 holds the final-review amendments), \`practice-triad-marking-design\``, and in the plans line change `\`spanish-ui\`, \`practice\`.` to `\`spanish-ui\`, \`practice\`, \`practice-triad-marking\`.`

Section 8.A item 5, old `integrate the six branches` becomes `integrate the seven branches`. Add a new item at the end of list A (do not renumber the others, item B.5 refers to A.6):

```
7. Run `npm run dev`, open "Práctica", press "Mostrar respuesta" and check the pink ring: is it readable on your screen, does it sit on the notes you would play, and do the voicings feel right on the guitar (every shape spans at most 5 frets)?
```

Section 9, add after question 15:

```
16. Triad marking: is the pink ring readable on the real screen? If not, change `--mark` in `src/app/styles.css`.
17. Triad marking: should the legend also list the frets (for example "traste 6, 6 y 4")?
18. Follow-up, not adopted: voicings are capped at a span of 4 frets (5 counted inclusively), which removed 73 wide shapes such as E major root position from the open low E (`0 / 11 / 9`). Excluding open strings from the span (a real player uses them freely) would keep 26 more prompts (649 instead of 623). Adopt it?
```

Section 10 item 1, old:

```
1. `git switch feat/practice` and `git pull`; run `npm test` to confirm the baseline (25 files / 599 tests).
```

new:

```
1. `git switch feat/practice-triad-marking` and `git pull`; run `npm test` to confirm the baseline (25 files / 649 tests).
```

- [ ] **Step 2: Amend `docs/superpowers/specs/2026-10-19-practice-design.md` section 10**

Insert this paragraph immediately before the line that starts with `Not changed (deferred, owner questions or UX ideas):`:

```
5. **Superseded by the triad marking spec (`2026-10-19-practice-triad-marking-design.md`).** Item 1 above is replaced: a prompt is playable only when a closed triad on three adjacent strings, spanning at most 5 frets counted inclusively, exists for it (`triadVoicing`), and root position is no longer always playable. The answer marks that triad with a pink ring.

```

- [ ] **Step 3: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row below it per task, using the real commit hashes from `git log --oneline -4`:

```
| 2026-10-20 | Task 1 | done (<hash>) | triadVoicing, isPlayable = voicing exists; suite 25 files / 638 tests |
| 2026-10-20 | Task 2 | done (<hash>) | marked highlights, .note-ring, --mark; suite 25 / 641 |
| 2026-10-20 | Task 3 | done (<hash>) | PracticePanel marking, markLegend, Spanish guard; suite 25 / 649 |
| 2026-10-20 | Task 4 | done (this commit) | STATUS.md and practice-design amendment; owner acceptance pending |
```

Also change the `Plan | written` row's notes cell from `Not started: no task has been executed` to `Baseline on feat/practice: 25 test files, 599 tests passing`.

- [ ] **Step 4: Full verification**

Run: `npm test` (expected: 25 files, 649 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (only the three docs files modified).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-19-practice-design.md docs/superpowers/plans/2026-10-19-practice-triad-marking.md
git commit -m "docs: record practice triad marking state and owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. `npm run dev`, open "Práctica". Press "Mostrar respuesta": all chord notes are drawn as before; exactly three have a pink ring and the legend `Círculo rosa: la tríada pedida (cuerdas X, Y y Z).` names their strings from the lowest string up.
2. The ring is a ring only (no fill) on both green and orange (root) dots, and visible against the dark board.
3. Play the three ringed notes: for root position the bottom note is the root, for first inversion the third, for second inversion the fifth, and they sit on three adjacent strings.
4. Press "Siguiente" many times: no prompt appears with the root on a string where no triad fits (for example root position on string 1 or 2).
5. Report any voicing that is awkward to play and answer the open items 16-18 in `STATUS.md`.

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-19 | Plan | written | Baseline on feat/practice: 25 test files, 599 tests passing |
| 2026-10-20 | Task 1 | done (288d368) | triadVoicing, isPlayable = voicing exists; suite 25 files / 638 tests |
| 2026-10-20 | Task 2 | done (fbdf5a8) | marked highlights, .note-ring, --mark; suite 25 / 641 |
| 2026-10-20 | Task 3 | done (56a7b2f) | PracticePanel marking, markLegend, Spanish guard; suite 25 / 649 |
| 2026-10-20 | Task 4 | done (this commit) | STATUS.md and practice-design amendment; owner acceptance pending |
| 2026-10-20 | Final review | done | Opus whole-branch review: no Critical; brute-force oracle matched all 1080 prompts; docs fixes applied in the commit after 217903b |

### Rulings made during execution

- Draw-order worry (a later neighbouring dot painting over an earlier ring) closed by the final review: the string gap (30) is larger than ring outer radius 15.25 plus dot radius 12, so nothing overlaps. Cost if wrong: a visual tweak.
- Ring vs fret numbers: the ring crossing the fret numbers under string-6 notes was not changed in code, because a layout tweak needs the owner's eye on the real screen (owner question 4). Cost if wrong: a small follow-up commit.
- Span cap = 4 was applied before this execution, on the owner's example (a diminished triad on string 6 covers 5 frets), because the measured spans are bimodal (caps 4 to 8 give identical results). Cost if wrong: a one-constant change.

### Questions for the owner

1. Is the pink ring readable on the real screen (`--mark`)?
2. Should the legend also list the frets?
3. Follow-up: exclude open strings from the span (649 prompts instead of 623)?
4. The pink ring on string 6 touches the fret numbers drawn below the board. Acceptable, or move the numbers down a few units?

### Deferred minors (not fixed)

- Task 1: `answerFor` runs before the string-set bounds check in `triadVoicing` (performance nit in redraw loops).
- Task 1: `MAX_BASS_FRET` still says "bass" though it bounds every voicing note (plan-mandated name).
- Task 1: two tests overlap (root position strings 1-2 versus string set does not fit).
- Task 2: the second CSS selector `.note-dot.root circle.note-ring` is redundant (defensive).
- Task 2: draw-order worry, closed by the final review (string gap 30 > ring 15.25 + dot 12).
- Task 3: `markLegend` is unguarded for fewer than 2 strings (unreachable; `triadVoicing` always returns 3; plan-mandated form).
- Task 3: `triad.some` runs per highlight (negligible); test constants mirror `Fretboard.tsx`.
- Final review: the ring (outer radius 15.25) crosses the top of the fret numbers under notes on string 6 (owner question 4).
- Final review: two rings on adjacent strings at the same fret overlap by 0.5 units (intended).
