# Triad Explorer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a fifth tab, "Tríadas", where the owner picks a root, a chord type and one of the four adjacent-string sets and sees the three inversions of the closed triad at once on the fretboard, each with its own outline and text tag.

**Architecture:** The enumeration inside `triadVoicing` (`src/core/practice.ts`) becomes a shared internal helper that returns every valid combination; `triadVoicing` keeps picking the best one for a fixed root, and the new pure `triadShapes` returns all of them per inversion. `Fretboard` gains an optional `shapes` prop that draws an outline band under the dots and a text tag above each shape (a pure `layoutTags` keeps the tags apart and inside the drawing); the new `TriadExplorer` component holds the three selectors, builds the dots from `TriadShape.tones` and wires into `App` as a fifth tab.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-20-triad-explorer-design.md` (builds on `docs/superpowers/specs/2026-10-19-practice-triad-marking-design.md`). Read `docs/superpowers/STATUS.md` for conventions and process. Section 9 of the spec (added in Task 5) records the small amendments this plan makes.

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root. Work branch: `feat/triad-explorer` (based on `feat/practice-triad-marking`). Do not switch branches. Do not push.
- Baseline before this plan: **25 test files / 650 tests passing**, `npx tsc --noEmit` clean, `npm run build` ok. Expected totals after each task (computed by applying this plan to a scratch copy of the project and running the suite after every step): Task 1 = 25 files / 667 tests, Task 2 = 26 / 681, Task 3 = 27 / 696, Task 4 = 27 / 714, Task 5 = 27 / 714 (docs only).
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** Text a person sees is neutral Spanish, copied character for character from this plan (it is spec section 6): tab `Tríadas`; selector labels `Raíz`, `Tipo de acorde`, `Grupo de cuerdas`; string-set options `Cuerdas 6-5-4`, `Cuerdas 5-4-3`, `Cuerdas 4-3-2`, `Cuerdas 3-2-1`; chord-type options the existing `QUALITY_NAMES` capitalized; shape tags the existing `INVERSION_NAMES` capitalized (`Posición fundamental`, `Primera inversión`, `Segunda inversión`); empty state `Sin forma de hasta 5 trastes para la primera inversión en este grupo de cuerdas.` (the inversion name varies, lower case). The section label `Explorador de tríadas` is the only Spanish string added beyond section 6 (an `aria-label`).
- Core string index stays 0 = lowest string (see `src/core/tuning.ts`); the number shown to people is `6 - stringIndex` (string 1 = thinnest). `TRIAD_STRING_SETS = [0, 1, 2, 3]` holds the lowest core string index of each set; set 0 is strings 6-5-4 and set 3 is strings 3-2-1.
- Shape rules are exactly those of the practice triad marking: three adjacent strings, the bottom note defines the inversion, tones from the lowest string up `R-3-5` / `3-5-R` / `5-R-3` (indexes into `chord.tones` `[0,1,2]` / `[1,2,0]` / `[2,0,1]`), pitch strictly rising, span (highest fret minus lowest fret, an open string counts as fret 0) at most `MAX_TRIAD_SPAN = 4`, matched by pitch class. The chord is built with `buildChord(rootNameFor(rootPitchClass, quality), quality)`, so spelling matches Práctica.
- `triadShapes(rootPitchClass, quality, lowestString, fretCount)` returns, for each inversion in `PRACTICE_INVERSIONS` order, every valid shape with frets `0..fretCount`, ordered by the lowest fret of the shape; an inversion with no shape contributes nothing; `lowestString` outside `0..3` returns `[]`. `triadVoicing` keeps its exact signature and results: all existing tests, including the pinned 623 count, pass unchanged.
- Shapes are told apart by an outline and a text tag, not by colour. The chord root stays orange (`role: 'root'`, degree `1`), the other notes keep the existing dot colour. **No new colour token** (the outline and the tag use `--accent`, the tag halo uses `--panel`). Only the notes of the shapes are drawn (no other chord notes). The tab follows the global label mode and the global 12/24 fret selector (default 12). The existing four tabs are not changed.
- Strict TDD: write the failing test, see it fail for the expected reason, implement, see it pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`. DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)` (already true in the files edited here).
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution**. Avoid bulk `sed` rewrites of test files.
- Scratch scripts go in the session scratchpad, never inside the project.

## Review Focus

The failure modes the spec implies that are most likely to bite, most likely first. Each one has a pinning test in the task named at the end of its line.

1. **The refactor silently changes `triadVoicing`** (a different enumeration order flips a tie, or the fixed-root slot is no longer pinned). Under the span cap every tie in the old sweep was between over-cap voicings, so the old tests never exercised the tie-break and would not notice. A frozen fingerprint of all 1080 prompts (`d7691719`, computed from the code before the refactor and equal after) now pins it, next to the existing 623 playable count. (Task 1: "keeps the voicing of every candidate prompt exactly as it was", step 2 runs it green BEFORE the refactor.)
2. **Shapes repeated, duplicated or misordered, above all on 24 frets.** On 24 frets every shape has a copy one octave higher (662 of the 720 combinations have two or more shapes, two have three: the all-open `0/0/0`, `12/12/12`, `24/24/24`); a repeated position would also give React two dots with the same key (`dot-<string>-<fret>`). The order is inversion order, then lowest fret, with a total tie-break. (Task 1: "repeats a shape an octave higher", "keeps an all-open shape and its octave copies", the invariants test that also rejects a position listed twice, the pinned tally.)
3. **The outline paints over the dots, or paints black.** An SVG path without `fill="none"` fills black, and a path drawn after the dots hides them. The outline is drawn before the dots and carries `fill="none"` as an attribute. jsdom does not compute the cascade, so the colour and opacity (CSS) cannot be unit tested: Task 2 has a build-output check and the owner checks it by eye. (Task 2: "runs each outline through the three dot centres ... without a fill", "draws the outlines under the dots".)
4. **Tags collide or get clipped.** Measured on the real shapes: with one row of tags, 235 of the 240 (root, type, string set) combinations on 24 frets have tags that touch (less than 6 units apart) or overlap, because the board is compressed above fret 12; on 12 frets none does. Tags near the nut or the last fret would also leave the drawing. A pure layout puts a touching tag on a second row and clamps tags inside the drawing; the extra room above the board is reserved only when `shapes` is passed, so the other tabs keep their size. (Task 2: all `layoutTags` tests, "stacks tags that would touch on a second row ...", "keeps a tag ... inside the drawing", "reserves room above the board ... only when shapes are given".)
5. **Empty-state wording per inversion, and what it claims.** The line names the missing inversion in lower case (`posición fundamental`, `primera inversión`, `segunda inversión`, all feminine, so `para la ...` reads correctly for each). For 58 of the 720 combinations no shape fits in the first 12 frets, and every one of them has a shape on 24 frets, so on a 12-fret board the spec wording ("Sin forma de hasta 5 trastes ...") can appear for an inversion that exists higher on the neck. The wording stays as the spec says; the test pins that it appears on 12 frets and disappears on 24, and the owner is asked (STATUS question 24). (Task 3: "says which inversion has no shape in the visible frets", "shows more shapes on 24 frets than on 12, and finds an inversion that is missing on 12".)

Also pinned, not in the top five: the root options are spelled per chord type with the Práctica spelling and the selected pitch class survives a type change (pitch class 1 is `Db` for major and `C#` for minor). (Task 3: "spells the root options ...".)

### Sweep results (the exact algorithm of Task 1, run on a scratch copy of the project)

- **Refactor safe:** the new `triadVoicing` and the pre-refactor one return identical voicings (or both `undefined`) for all 1080 candidate prompts (0 differences, 623 playable).
- **Consistent with Práctica:** for all 623 prompts that have a voicing, that voicing is among `triadShapes` for the same root pitch class, type and string set on 12 frets (0 missing).
- **Shape invariants** over all 12 roots x 5 types x 4 string sets x {12, 24} frets (2048 shapes): three adjacent strings starting at the set, rising absolute pitch, the right tone per slot, span at most 4, frets within `0..fretCount`, no repeated position, inversion order then lowest fret order. 0 violations.
- **Combinations without a shape** (12 roots x 5 types x 4 sets x 3 inversions = 720): 58 have none within 12 frets (all of them have at least one within 24: for example F major root position on strings 6-5-4 is `13/12/10`); 0 have none within 24. Each of the 58 belongs to a different (root, type, string set), so at most one inversion of the three is ever missing on 12 frets.
- **Repeats:** 2 combinations have two shapes within 12 frets (E minor first inversion on strings 3-2-1: `0/0/0` and `12/12/12`; G major second inversion on strings 4-3-2: `0/0/0` and `12/12/12`); within 24 frets 662 of 720 have two or more (660 have two, those two have three).
- **Spec worked example:** C major on strings 6-5-4 within 12 frets: root position `8/7/5` (C E G), first inversion `12/10/10` (E G C), second inversion `3/3/2` (G C E). On 24 frets each repeats at `20/19/17`, `24/22/22`, `15/15/14`.
- **Tags:** with one row, tags would touch (gap under 6 units, text estimated at 6.5 units per character of 11 px) on 235 of the 240 (root, type, set) combinations on 24 frets and on none on 12 frets. With the two-row layout of Task 2 the maximum number of rows needed is 2 on 24 frets (those 235 combinations need the second row) and 1 on 12 frets.
- **Discrepancies between the spec and the real code** (none changes a rule; all are recorded as amendments in Task 5): (a) tags need a second row on 24 frets; (b) the empty-state line can show on 12 frets for an inversion that exists on 24; (c) the outline is a translucent band, not a hairline (a design choice inside "rounded outline, stroke only"); (d) `Fretboard` reserves more room above the board when `shapes` is given.

---

## File Structure

| File | Change |
|---|---|
| `src/core/practice.ts` | shared `triadCombinations` helper; `triadVoicing` uses it; new `TRIAD_STRING_SETS`, `TriadShape`, `triadShapes` |
| `src/core/practice.test.ts` | frozen-behaviour test, `triadShapes` tests |
| `src/ui/tagLayout.ts`, `src/ui/tagLayout.test.ts` | new: pure `layoutTags` and the tag constants |
| `src/ui/Fretboard.tsx`, `src/ui/Fretboard.test.tsx` | `shapes` prop: outline path under the dots, text tag above each shape |
| `src/ui/highlights.ts`, `src/ui/highlights.test.ts` | `shapeHighlights` (dots from `TriadShape.tones`), shared `toneLabel` |
| `src/ui/practiceText.ts`, `src/ui/practiceText.test.ts` | `stringSetLabel`, `emptyShapeText` |
| `src/ui/TriadExplorer.tsx`, `src/ui/TriadExplorer.test.tsx` | new: the three selectors, the board, the empty-state lines |
| `src/app/App.tsx`, `src/app/App.test.tsx` | fifth tab `triads` |
| `src/app/spanish.test.tsx` | scan the new tab, add the new strings to the self-check lists |
| `src/app/styles.css` | `.shape-outline`, `.shape-tag`, `.triad-explorer`, `.triad-empty` (no new token) |
| `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-triad-explorer-design.md` | Task 5 documentation |

---

### Task 1: Core `triadShapes` on a shared enumeration

**Files:**
- Modify: `src/core/practice.ts`
- Test: `src/core/practice.test.ts`

**Interfaces:**
- Consumes (existing in `practice.ts`): `PitchClass` (from `./notes`), `ChordTone`, `FretPosition`, `noteAt`, `buildChord`, `rootNameFor`, `answerFor`, `PracticePrompt`, `PRACTICE_INVERSIONS`, `PracticeInversion`, `PracticeQuality`, `VOICING_ORDER`, `MAX_TRIAD_SPAN`, `MAX_BASS_FRET`, `STRING_COUNT`, `VoicingCandidate`, `isBetter`.
- Produces: `export const TRIAD_STRING_SETS: readonly number[]` (`[0, 1, 2, 3]`); `export interface TriadShape { readonly inversion: PracticeInversion; readonly positions: readonly FretPosition[]; readonly tones: readonly ChordTone[] }`; `export function triadShapes(rootPitchClass: PitchClass, quality: PracticeQuality, lowestString: number, fretCount: 12 | 24): readonly TriadShape[]`. `triadVoicing` and `isPlayable` keep their signatures. Tasks 3 and later rely on `triadShapes` and `TriadShape`.

- [ ] **Step 1: Freeze the current behaviour of `triadVoicing`**

This task starts with a refactor, so the safety net comes first. Append this block at the end of `src/core/practice.test.ts` (it uses only imports the file already has):

```ts
describe('triadVoicing (frozen behaviour)', () => {
  // A fingerprint of the voicing of all 1080 candidate prompts. It must not change when the enumeration is
  // refactored: it pins the tie-breaks (smaller span, then lower highest fret, then lower lowest fret).
  it('keeps the voicing of every candidate prompt exactly as it was', () => {
    const parts: string[] = [];
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const voicing = triadVoicing(buildPrompt(stringIndex, fret, quality, inversion));
            parts.push(voicing ? voicing.map((p) => `${p.string}:${p.fret}`).join('/') : '-');
          }
        }
      }
    }
    expect(parts).toHaveLength(1080);
    let hash = 0x811c9dc5; // FNV-1a over the joined text
    for (const char of parts.join(',')) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    expect(hash.toString(16)).toBe('d7691719');
  });
});
```

- [ ] **Step 2: Run it to verify it passes on the code as it is today**

Run: `npx vitest run src/core/practice.test.ts`
Expected: PASS, 94 tests (93 before plus this one). The fingerprint `d7691719` was computed from the pre-refactor code; if this test fails here, stop: the fingerprint copy is wrong, not the code.

- [ ] **Step 3: Write the failing `triadShapes` tests**

In `src/core/practice.test.ts`, make these three import edits.

Replace:

```ts
  PracticeQuality,
  answerFor,
```

with:

```ts
  PracticeQuality,
  TRIAD_STRING_SETS,
  TriadShape,
  answerFor,
```

Replace:

```ts
  rootNameFor,
  triadVoicing,
} from './practice';
```

with:

```ts
  rootNameFor,
  triadShapes,
  triadVoicing,
} from './practice';
```

Replace:

```ts
import { noteAt } from './fretboard';
```

with:

```ts
import { FretPosition, noteAt } from './fretboard';
import { buildChord } from './harmony';
```

Then append at the end of the file:

```ts
describe('TRIAD_STRING_SETS', () => {
  it('lists the lowest core string of the four adjacent-string sets (6-5-4, 5-4-3, 4-3-2, 3-2-1)', () => {
    expect(TRIAD_STRING_SETS).toEqual([0, 1, 2, 3]);
  });
});

describe('triadShapes', () => {
  // Tone indexes (into chord.tones = [root, third, fifth]) from the lowest string to the highest.
  const TONE_ORDER: Record<PracticeInversion, readonly number[]> = {
    root: [0, 1, 2],
    first: [1, 2, 0],
    second: [2, 0, 1],
  };
  /** "first 12/10/10 E-G-C": inversion, frets from the lowest string up, note names. */
  const summary = (shapes: readonly TriadShape[]) =>
    shapes.map((s) => `${s.inversion} ${s.positions.map((p) => p.fret).join('/')} ${s.tones.map((t) => t.note).join('-')}`);
  const countOf = (shapes: readonly TriadShape[], inversion: PracticeInversion) =>
    shapes.filter((s) => s.inversion === inversion).length;

  it('returns the three inversions of C major on strings 6-5-4, in practice order', () => {
    expect(summary(triadShapes(0, 'maj', 0, 12))).toEqual([
      'root 8/7/5 C-E-G',
      'first 12/10/10 E-G-C',
      'second 3/3/2 G-C-E',
    ]);
  });

  it('puts the positions on three adjacent strings, lowest string first', () => {
    const [root] = triadShapes(0, 'maj', 0, 12);
    expect(root?.positions).toEqual([
      { string: 0, fret: 8 },
      { string: 1, fret: 7 },
      { string: 2, fret: 5 },
    ]);
    const onStringsThreeToOne = triadShapes(0, 'maj', 3, 12);
    expect(summary(onStringsThreeToOne)).toEqual(['root 5/5/3 C-E-G', 'first 9/8/8 E-G-C', 'second 0/1/0 G-C-E']);
    expect(onStringsThreeToOne[2]?.positions.map((p) => p.string)).toEqual([3, 4, 5]);
  });

  it.each([
    ['maj', ['root 5/4/2 D-F#-A', 'first 9/7/7 F#-A-D', 'second 12/12/11 A-D-F#']],
    ['min', ['root 5/3/2 D-F-A', 'first 8/7/7 F-A-D', 'second 12/12/10 A-D-F']],
    ['dim', ['root 5/3/1 D-F-Ab', 'first 8/6/7 F-Ab-D', 'second 11/12/10 Ab-D-F']],
    ['aug', ['root 5/4/3 D-F#-A#', 'first 9/8/7 F#-A#-D']],
    ['majb5', ['root 5/4/1 D-F#-Ab', 'first 9/6/7 F#-Ab-D', 'second 11/12/11 Ab-D-F#']],
  ] as const)('shapes D %s on strings 5-4-3 within 12 frets', (quality, expected) => {
    expect(summary(triadShapes(2, quality, 1, 12))).toEqual(expected);
  });

  it('spells the tones like Practice does (fewest accidentals)', () => {
    expect(triadShapes(1, 'maj', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['Db', 'F', 'Ab']);
    expect(triadShapes(1, 'min', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['C#', 'E', 'G#']);
    expect(triadShapes(6, 'aug', 0, 12)[0]?.tones.map((t) => t.note)).toEqual(['Gb', 'Bb', 'D']);
  });

  it('omits an inversion that has no shape within the frets, and finds it higher on 24 frets', () => {
    // F major on strings 6-5-4: the root position at the nut would be 1/0/10 (span 10).
    expect(summary(triadShapes(5, 'maj', 0, 12))).toEqual(['first 5/3/3 A-C-F', 'second 8/8/7 C-F-A']);
    expect(summary(triadShapes(5, 'maj', 0, 24))).toEqual([
      'root 13/12/10 F-A-C',
      'first 5/3/3 A-C-F',
      'first 17/15/15 A-C-F',
      'second 8/8/7 C-F-A',
      'second 20/20/19 C-F-A',
    ]);
  });

  it('repeats a shape an octave higher on 24 frets, ordered by the lowest fret within each inversion', () => {
    expect(summary(triadShapes(0, 'maj', 0, 24))).toEqual([
      'root 8/7/5 C-E-G',
      'root 20/19/17 C-E-G',
      'first 12/10/10 E-G-C',
      'first 24/22/22 E-G-C',
      'second 3/3/2 G-C-E',
      'second 15/15/14 G-C-E',
    ]);
  });

  it('keeps an all-open shape and its octave copies (E minor on strings 3-2-1, first inversion)', () => {
    expect(summary(triadShapes(4, 'min', 3, 12))).toEqual([
      'root 9/8/7 E-G-B',
      'first 0/0/0 G-B-E',
      'first 12/12/12 G-B-E',
      'second 4/5/3 B-E-G',
    ]);
    expect(countOf(triadShapes(4, 'min', 3, 24), 'first')).toBe(3);
  });

  it('returns nothing for a string set outside 0-3', () => {
    for (const lowestString of [-1, 4, 5, 1.5, Number.NaN]) {
      expect(triadShapes(0, 'maj', lowestString, 12), `set ${lowestString}`).toEqual([]);
    }
  });

  it('returns only valid closed triads: adjacent strings, rising pitch, right tone per slot, span within the cap, frets on the board', () => {
    for (const fretCount of [12, 24] as const) {
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        for (const quality of PRACTICE_QUALITIES) {
          const chord = buildChord(rootNameFor(pitchClass, quality), quality);
          for (const set of TRIAD_STRING_SETS) {
            const where = `${rootNameFor(pitchClass, quality)} ${quality} set ${set} frets ${fretCount}`;
            const positions = new Set<string>();
            let previousRank = -1;
            let previousLowest = -1;
            for (const shape of triadShapes(pitchClass, quality, set, fretCount)) {
              expect(shape.positions, where).toHaveLength(3);
              expect(shape.tones, where).toEqual(TONE_ORDER[shape.inversion].map((index) => chord.tones[index]));
              const frets = shape.positions.map((p) => p.fret);
              expect(Math.max(...frets) - Math.min(...frets), where).toBeLessThanOrEqual(MAX_TRIAD_SPAN);
              shape.positions.forEach((p, slot) => {
                expect(p.string, where).toBe(set + slot);
                expect(p.fret, where).toBeGreaterThanOrEqual(0);
                expect(p.fret, where).toBeLessThanOrEqual(fretCount);
                expect(noteAt(p.string, p.fret).pitchClass, where).toBe(shape.tones[slot]?.pitchClass);
                if (slot > 0) {
                  const below = shape.positions[slot - 1] as FretPosition;
                  expect(noteAt(p.string, p.fret).pitch, where).toBeGreaterThan(noteAt(below.string, below.fret).pitch);
                }
                const key = `${p.string}:${p.fret}`;
                expect(positions.has(key), `${where}: ${key} listed twice`).toBe(false);
                positions.add(key);
              });
              const rank = PRACTICE_INVERSIONS.indexOf(shape.inversion);
              const lowest = Math.min(...frets);
              expect(rank, where).toBeGreaterThanOrEqual(previousRank);
              if (rank === previousRank) expect(lowest, where).toBeGreaterThanOrEqual(previousLowest);
              previousRank = rank;
              previousLowest = lowest;
            }
          }
        }
      }
    }
  });

  it('contains, for every Practice prompt that has a voicing, that same voicing', () => {
    let checked = 0;
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) {
            const voicing = triadVoicing(buildPrompt(stringIndex, fret, quality, inversion));
            if (!voicing) continue;
            checked++;
            const lowestString = (voicing[0] as FretPosition).string;
            const shapes = triadShapes(noteAt(stringIndex, fret).pitchClass, quality, lowestString, 12);
            const where = `${quality} ${inversion} string index ${stringIndex} fret ${fret}`;
            expect(shapes.filter((s) => s.inversion === inversion).map((s) => s.positions), where).toContainEqual(voicing);
          }
        }
      }
    }
    expect(checked).toBe(623);
  });

  // Pins the shape counts of the 720 (root, quality, string set, inversion) combinations, so a rule change is noticed.
  it('has no shape for 58 combinations on 12 frets, none on 24, and two or more for 662 on 24', () => {
    const tally = { missing12: 0, missing24: 0, repeated12: 0, repeated24: 0 };
    for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const set of TRIAD_STRING_SETS) {
          const shapes12 = triadShapes(pitchClass, quality, set, 12);
          const shapes24 = triadShapes(pitchClass, quality, set, 24);
          for (const inversion of PRACTICE_INVERSIONS) {
            if (countOf(shapes12, inversion) === 0) tally.missing12++;
            if (countOf(shapes24, inversion) === 0) tally.missing24++;
            if (countOf(shapes12, inversion) >= 2) tally.repeated12++;
            if (countOf(shapes24, inversion) >= 2) tally.repeated24++;
          }
          // Every shape of the 12-fret board is also on the 24-fret board, with its copy one octave higher.
          const keys24 = new Set(shapes24.map((s) => `${s.inversion} ${s.positions.map((p) => p.fret).join('/')}`));
          for (const shape of shapes12) {
            const frets = shape.positions.map((p) => p.fret);
            expect(keys24.has(`${shape.inversion} ${frets.join('/')}`)).toBe(true);
            expect(keys24.has(`${shape.inversion} ${frets.map((fret) => fret + 12).join('/')}`)).toBe(true);
          }
        }
      }
    }
    expect(tally).toEqual({ missing12: 58, missing24: 0, repeated12: 2, repeated24: 662 });
  });
});
```

- [ ] **Step 4: Run the tests to verify they fail**

Run: `npx vitest run src/core/practice.test.ts`
Expected: FAIL, 16 failed | 94 passed (110). Every `TRIAD_STRING_SETS` / `triadShapes` test fails with `TypeError: triadShapes is not a function` or `TypeError: TRIAD_STRING_SETS is not iterable` (the two names are not exported yet). The frozen-behaviour test and all older tests still pass.

- [ ] **Step 5: Implement**

In `src/core/practice.ts`, replace the whole docblock and the function `triadVoicing` (from the line `/**` that starts "The closed triad on three adjacent strings that matches the prompt" through the closing `}` of `triadVoicing`; `VOICING_ORDER`, `VoicingCandidate` and `isBetter` above it stay untouched, and so does `isPlayable` below it) with the following. Old text:

```ts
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
```

New text:

```ts
/**
 * Every closed-triad combination on three adjacent strings. `pitchClasses` holds the required pitch class of each
 * string slot (lowest string first), frets run from 0 to `maxFret`, and `fixed` pins one slot to one fret.
 * A combination is valid when the pitch rises from string to string and its span is at most MAX_TRIAD_SPAN.
 * Enumeration order: fret of the lowest string, then the middle one, then the highest one, each ascending.
 */
function triadCombinations(
  pitchClasses: readonly PitchClass[],
  lowestString: number,
  maxFret: number,
  fixed?: { readonly slot: number; readonly fret: number },
): VoicingCandidate[] {
  const fretsPerSlot = pitchClasses.map((pitchClass, slot): number[] => {
    if (fixed && slot === fixed.slot) return [fixed.fret];
    const frets: number[] = [];
    for (let fret = 0; fret <= maxFret; fret++) {
      if (noteAt(lowestString + slot, fret).pitchClass === pitchClass) frets.push(fret);
    }
    return frets;
  });

  const combinations: VoicingCandidate[] = [];
  for (const low of fretsPerSlot[0] as number[]) {
    for (const middle of fretsPerSlot[1] as number[]) {
      for (const high of fretsPerSlot[2] as number[]) {
        const frets = [low, middle, high];
        const pitches = frets.map((fret, slot) => noteAt(lowestString + slot, fret).pitch);
        if (!pitches.every((pitch, slot) => slot === 0 || pitch > (pitches[slot - 1] as number))) continue;
        const highest = Math.max(...frets);
        const lowest = Math.min(...frets);
        if (highest - lowest > MAX_TRIAD_SPAN) continue;
        combinations.push({ frets, span: highest - lowest, highest, lowest });
      }
    }
  }
  return combinations;
}

/**
 * The closed triad on three adjacent strings that matches the prompt: the prompted root stays where it is and
 * the other two tones go on the neighbouring strings so that the bass tone of the inversion is the lowest note.
 * Of the valid combinations (see triadCombinations) the best one wins. Positions are ordered from the lowest
 * string to the highest. `undefined` when the string set does not fit on the neck or no combination within
 * frets 0-12 is valid.
 */
export function triadVoicing(prompt: PracticePrompt): readonly FretPosition[] | undefined {
  const order = VOICING_ORDER[prompt.inversion];
  const tones = answerFor(prompt).chord.tones;
  const rootSlot = order.indexOf(0);
  const lowestString = prompt.stringIndex - rootSlot;
  if (lowestString < 0 || lowestString + order.length > STRING_COUNT) return undefined;

  const pitchClasses = order.map((toneIndex) => (tones[toneIndex] as ChordTone).pitchClass);
  const fixed = { slot: rootSlot, fret: prompt.fret };
  let best: VoicingCandidate | undefined;
  for (const candidate of triadCombinations(pitchClasses, lowestString, MAX_BASS_FRET, fixed)) {
    if (!best || isBetter(candidate, best)) best = candidate;
  }
  return best?.frets.map((fret, slot) => ({ string: lowestString + slot, fret }));
}

/** Lowest core string index of each adjacent-string set: 0 = strings 6-5-4, 1 = 5-4-3, 2 = 4-3-2, 3 = 3-2-1. */
export const TRIAD_STRING_SETS: readonly number[] = [0, 1, 2, 3];

export interface TriadShape {
  readonly inversion: PracticeInversion;
  /** Three core positions, lowest string first. */
  readonly positions: readonly FretPosition[];
  /** The chord tone on each position, same order. */
  readonly tones: readonly ChordTone[];
}

/** Lower shapes first: by lowest fret, then highest fret, then the frets of the lowest and the middle string. */
function byLowestFret(a: VoicingCandidate, b: VoicingCandidate): number {
  return (
    a.lowest - b.lowest ||
    a.highest - b.highest ||
    (a.frets[0] as number) - (b.frets[0] as number) ||
    (a.frets[1] as number) - (b.frets[1] as number)
  );
}

/**
 * Every closed triad of a chord on one set of three adjacent strings (`lowestString` 0-3), for the three
 * inversions in PRACTICE_INVERSIONS order, each inversion ordered by the lowest fret of the shape. Frets run from
 * 0 to `fretCount`. The chord is spelled like Practice does. An inversion without any shape contributes nothing;
 * a `lowestString` outside TRIAD_STRING_SETS gives an empty array.
 */
export function triadShapes(
  rootPitchClass: PitchClass,
  quality: PracticeQuality,
  lowestString: number,
  fretCount: 12 | 24,
): readonly TriadShape[] {
  if (!TRIAD_STRING_SETS.includes(lowestString)) return [];
  const chord = buildChord(rootNameFor(rootPitchClass, quality), quality);
  return PRACTICE_INVERSIONS.flatMap((inversion) => {
    const tones = VOICING_ORDER[inversion].map((toneIndex) => chord.tones[toneIndex] as ChordTone);
    const pitchClasses = tones.map((tone) => tone.pitchClass);
    return triadCombinations(pitchClasses, lowestString, fretCount)
      .sort(byLowestFret)
      .map(
        (candidate): TriadShape => ({
          inversion,
          positions: candidate.frets.map((fret, slot) => ({ string: lowestString + slot, fret })),
          tones,
        }),
      );
  });
}
```

The enumeration loops, the validity checks and the order in which `triadVoicing` offers candidates to `isBetter` are unchanged, so every tie resolves as before. `PitchClass` is already imported in this file.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/core/practice.test.ts`
Expected: PASS (110 tests in this file).

Then run: `npx tsc --noEmit` (expected: no output) and `npm test` (expected: 25 files, 667 tests pass).

- [ ] **Step 7: Commit**

```bash
git add src/core/practice.ts src/core/practice.test.ts
git commit -m "feat: add triadShapes on a shared triad enumeration"
```

---

### Task 2: `Fretboard` shapes: outline under the dots, tags above, tag layout

**Files:**
- Create: `src/ui/tagLayout.ts`, `src/ui/tagLayout.test.ts`
- Modify: `src/ui/Fretboard.tsx`, `src/app/styles.css`
- Test: `src/ui/Fretboard.test.tsx`

**Interfaces:**
- Consumes: `noteCenterX(fret, fretCount, boardWidth)` and `stringY(string, stringCount, boardHeight)` from `./geometry`; `HighlightedPosition`; for the domain test only `triadShapes`, `PRACTICE_QUALITIES`, `TRIAD_STRING_SETS` (Task 1) and `INVERSION_NAMES`, `capitalize` from `./practiceText`.
- Produces: `tagLayout.ts` exports `TAG_CHAR_WIDTH = 6.5`, `TAG_GAP = 6`, `TAG_ROWS = 2`, `TAG_ROW_HEIGHT = 16`, `TAG_OFFSET = 24`, `interface TagSource { label: string; positions: readonly { fret: number }[] }`, `interface PlacedTag { x: number; row: number }`, `layoutTags(shapes: readonly TagSource[], fretCount: number, boardWidth: number, minX: number, maxX: number): PlacedTag[]` (result in the order of `shapes`). `Fretboard.tsx` exports `interface FretboardShape { label: string; positions: readonly { string: number; fret: number }[] }` and `FretboardProps.shapes?: readonly FretboardShape[]`. When `shapes` is given, for each shape `Fretboard` renders `<path className="shape-outline" aria-hidden="true" fill="none" d="M x y L x y L x y">` before every `.note-dot`, and after the dots `<text className="shape-tag" x y>` with the label. Task 3 passes `shapes`.

- [ ] **Step 1: Write the failing `layoutTags` tests**

Create `src/ui/tagLayout.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { PRACTICE_QUALITIES, TRIAD_STRING_SETS, triadShapes } from '../core/practice';
import { noteCenterX } from './geometry';
import { INVERSION_NAMES, capitalize } from './practiceText';
import { TAG_CHAR_WIDTH, TAG_ROWS, layoutTags } from './tagLayout';

const BOARD_WIDTH = 1000;
const MIN_X = -50;
const MAX_X = 1020;

const shape = (label: string, ...frets: number[]) => ({ label, positions: frets.map((fret) => ({ fret })) });
const layout = (shapes: readonly ReturnType<typeof shape>[], fretCount: 12 | 24 = 12) =>
  layoutTags(shapes, fretCount, BOARD_WIDTH, MIN_X, MAX_X);

describe('layoutTags', () => {
  it('centres a tag over the three dots of its shape, on the first row', () => {
    const [tag] = layout([shape('Primera inversión', 5, 4, 2)]);
    const expected = ([5, 4, 2] as const).reduce((sum, fret) => sum + noteCenterX(fret, 12, BOARD_WIDTH), 0) / 3;
    expect(tag?.x).toBeCloseTo(expected, 10);
    expect(tag?.row).toBe(0);
  });

  it('keeps a tag inside the board when its shape sits at the nut or at the last fret', () => {
    const label = 'Posición fundamental';
    const half = (label.length * TAG_CHAR_WIDTH) / 2;
    const [atNut] = layout([shape(label, 0, 0, 0)]);
    const [atEnd] = layout([shape(label, 12, 12, 12)]);
    expect((atNut?.x as number) - half).toBeGreaterThanOrEqual(MIN_X);
    expect((atEnd?.x as number) + half).toBeLessThanOrEqual(MAX_X);
    expect(atNut?.x).toBeGreaterThan(noteCenterX(0, 12, BOARD_WIDTH));
  });

  it('keeps tags that do not touch on the same row', () => {
    const rows = layout([shape('Segunda inversión', 2, 2, 2), shape('Segunda inversión', 11, 11, 11)]).map((t) => t.row);
    expect(rows).toEqual([0, 0]);
  });

  it('puts the right-hand one of two touching tags on a second row and keeps the input order', () => {
    const rows = layout([shape('Primera inversión', 6, 6, 6), shape('Primera inversión', 5, 5, 5)]).map((t) => t.row);
    expect(rows).toEqual([1, 0]);
  });

  it('reuses the first row once the tags before it have ended', () => {
    const rows = layout([
      shape('Primera inversión', 3, 3, 3),
      shape('Primera inversión', 4, 4, 4),
      shape('Primera inversión', 11, 11, 11),
    ]).map((t) => t.row);
    expect(rows).toEqual([0, 1, 0]);
  });

  it('never needs more rows than the board reserves, and one row on 12 frets, for every triad', () => {
    let secondRowOn24 = 0;
    for (const fretCount of [12, 24] as const) {
      for (let pitchClass = 0; pitchClass < 12; pitchClass++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const set of TRIAD_STRING_SETS) {
            const shapes = triadShapes(pitchClass, quality, set, fretCount).map((s) => ({
              label: capitalize(INVERSION_NAMES[s.inversion]),
              positions: s.positions,
            }));
            const rows = layoutTags(shapes, fretCount, BOARD_WIDTH, MIN_X, MAX_X).map((t) => t.row);
            const where = `pitch class ${pitchClass} ${quality} set ${set} frets ${fretCount}`;
            expect(Math.max(...rows), where).toBeLessThan(TAG_ROWS);
            if (fretCount === 12) expect(Math.max(...rows), where).toBe(0);
            if (fretCount === 24 && Math.max(...rows) > 0) secondRowOn24++;
          }
        }
      }
    }
    expect(secondRowOn24).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `npx vitest run src/ui/tagLayout.test.ts`
Expected: FAIL: `Cannot find module './tagLayout'` (the file does not exist yet).

- [ ] **Step 3: Implement `layoutTags`**

Create `src/ui/tagLayout.ts`:

```ts
import { noteCenterX } from './geometry';

/** Estimated width of one character of a shape tag (11px semi-bold sans-serif), in board units. */
export const TAG_CHAR_WIDTH = 6.5;
/** Clear space kept between two tags on the same row. */
export const TAG_GAP = 6;
/** Clear space kept between a tag and the edge of the drawing. */
const EDGE_MARGIN = 2;
/** Rows of tags the board reserves room for. */
export const TAG_ROWS = 2;
/** Vertical distance between two rows of tags. */
export const TAG_ROW_HEIGHT = 16;
/** Distance from the highest string of a shape up to the centre of its tag on the first row. */
export const TAG_OFFSET = 24;

export interface TagSource {
  readonly label: string;
  /** At least one position. */
  readonly positions: readonly { readonly fret: number }[];
}

export interface PlacedTag {
  /** Centre of the tag. */
  readonly x: number;
  /** 0 = nearest to the board. */
  readonly row: number;
}

/**
 * Where the tag of each shape goes: centred over the dots of its shape, pulled inside [minX, maxX], and moved up
 * to the next row when it would touch a tag on the row below. The result has the order of `shapes`.
 */
export function layoutTags(
  shapes: readonly TagSource[],
  fretCount: number,
  boardWidth: number,
  minX: number,
  maxX: number,
): PlacedTag[] {
  const boxes = shapes.map((shape) => {
    const half = (shape.label.length * TAG_CHAR_WIDTH) / 2;
    const centre =
      shape.positions.reduce((sum, p) => sum + noteCenterX(p.fret, fretCount, boardWidth), 0) / shape.positions.length;
    const x = Math.min(Math.max(centre, minX + EDGE_MARGIN + half), maxX - EDGE_MARGIN - half);
    return { x, half };
  });

  const rows: number[] = new Array<number>(shapes.length).fill(0);
  const rowEnds: number[] = []; // right edge of the last tag placed on each row
  const leftToRight = boxes.map((_, index) => index).sort((a, b) => (boxes[a]?.x as number) - (boxes[b]?.x as number));
  for (const index of leftToRight) {
    const { x, half } = boxes[index] as { x: number; half: number };
    let row = 0;
    while (row < rowEnds.length && x - half < (rowEnds[row] as number) + TAG_GAP) row++;
    rowEnds[row] = x + half;
    rows[index] = row;
  }
  return boxes.map(({ x }, index) => ({ x, row: rows[index] as number }));
}
```

- [ ] **Step 4: Run them to verify they pass**

Run: `npx vitest run src/ui/tagLayout.test.ts`
Expected: PASS, 6 tests. (The last test sweeps every triad of Task 1 on 12 and 24 frets with the real tag labels; it needs Task 1.)

- [ ] **Step 5: Write the failing `Fretboard` tests**

In `src/ui/Fretboard.test.tsx`, replace the import line:

Replace:

```ts
import { Fretboard } from './Fretboard';
```

with:

```ts
import { Fretboard } from './Fretboard';
import { noteCenterX, stringY } from './geometry';
import { TAG_CHAR_WIDTH, TAG_ROW_HEIGHT } from './tagLayout';
```

and append this block at the end of the file (after the closing `});` of `describe('Fretboard', ...)`):

```tsx
describe('Fretboard shapes', () => {
  const BOARD_WIDTH = 1000; // mirrors Fretboard.tsx
  const BOARD_HEIGHT = 150;
  const STRING_COUNT = 6;
  const ROOT_SHAPE = {
    label: 'Posición fundamental',
    positions: [
      { string: 0, fret: 8 },
      { string: 1, fret: 7 },
      { string: 2, fret: 5 },
    ],
  };
  const FIRST_SHAPE = {
    label: 'Primera inversión',
    positions: [
      { string: 0, fret: 12 },
      { string: 1, fret: 10 },
      { string: 2, fret: 10 },
    ],
  };
  const numbersIn = (path: string | null) => (path?.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const viewBoxOf = (container: HTMLElement) =>
    (container.querySelector('svg')?.getAttribute('viewBox') ?? '').split(' ').map(Number);
  const tagsOf = (container: HTMLElement) =>
    [...container.querySelectorAll('.shape-tag')].map((tag) => ({
      text: tag.textContent ?? '',
      x: Number(tag.getAttribute('x')),
      y: Number(tag.getAttribute('y')),
    }));

  it('draws no outline and no tag without shapes', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[{ string: 0, fret: 8, label: 'C', role: 'root' }]} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(0);
    expect(container.querySelectorAll('.shape-tag')).toHaveLength(0);
  });

  it('draws one outline and one tag per shape, with the given labels', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE, FIRST_SHAPE]} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(2);
    expect(tagsOf(container).map((tag) => tag.text)).toEqual(['Posición fundamental', 'Primera inversión']);
  });

  it('runs each outline through the three dot centres, lowest string first, without a fill', () => {
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE]} />);
    const outline = container.querySelector('.shape-outline') as Element;
    expect(outline.tagName).toBe('path');
    expect(outline.getAttribute('fill')).toBe('none');
    expect(outline.getAttribute('d')?.startsWith('M')).toBe(true);
    expect(numbersIn(outline.getAttribute('d'))).toEqual(
      ROOT_SHAPE.positions.flatMap(({ string, fret }) => [
        noteCenterX(fret, 12, BOARD_WIDTH),
        stringY(string, STRING_COUNT, BOARD_HEIGHT),
      ]),
    );
  });

  it('draws the outlines under the dots and leaves the dots as they are', () => {
    const highlights = [
      { string: 0, fret: 8, label: 'C', role: 'root' as const },
      { string: 1, fret: 7, label: 'E', role: 'other' as const },
      { string: 2, fret: 5, label: 'G', role: 'other' as const },
    ];
    const { container } = render(<Fretboard fretCount={12} highlights={highlights} shapes={[ROOT_SHAPE]} />);
    const outline = container.querySelector('.shape-outline') as Element;
    const dots = [...container.querySelectorAll('.note-dot')];
    expect(dots).toHaveLength(3);
    for (const dot of dots) {
      expect(outline.compareDocumentPosition(dot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(container.querySelectorAll('.note-dot.root')).toHaveLength(1);
    expect(dots.map((dot) => dot.querySelector('text')?.textContent)).toEqual(['C', 'E', 'G']);
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });

  it('puts each tag above the highest string of its shape', () => {
    const lowStrings = render(<Fretboard fretCount={12} highlights={[]} shapes={[ROOT_SHAPE]} />);
    const [low] = tagsOf(lowStrings.container);
    expect(low?.y).toBe(stringY(2, STRING_COUNT, BOARD_HEIGHT) - 24);
    cleanup();
    const highStrings = render(
      <Fretboard
        fretCount={12}
        highlights={[]}
        shapes={[{ label: 'Segunda inversión', positions: [{ string: 3, fret: 0 }, { string: 4, fret: 1 }, { string: 5, fret: 0 }] }]}
      />,
    );
    const [high] = tagsOf(highStrings.container);
    expect(high?.y).toBe(-24);
  });

  it('reserves room above the board for the tags only when shapes are given', () => {
    const without = render(<Fretboard fretCount={12} highlights={[]} />);
    const withoutBox = viewBoxOf(without.container);
    cleanup();
    const withEmpty = render(<Fretboard fretCount={12} highlights={[]} shapes={[]} />);
    const withBox = viewBoxOf(withEmpty.container);
    expect(withBox[1]).toBeLessThan(withoutBox[1] as number);
    expect(withBox[3]).toBeGreaterThan(withoutBox[3] as number);
    // The tag row on the top string stays inside the drawing: its text is about 11 units high.
    expect(-(withBox[1] as number)).toBeGreaterThanOrEqual(24 + TAG_ROW_HEIGHT + 6);
  });

  it('keeps a tag that sits at the nut or at the last fret inside the drawing', () => {
    const atNut = { label: 'Posición fundamental', positions: [{ string: 0, fret: 0 }, { string: 1, fret: 0 }, { string: 2, fret: 0 }] };
    const atEnd = { label: 'Segunda inversión', positions: [{ string: 0, fret: 12 }, { string: 1, fret: 12 }, { string: 2, fret: 12 }] };
    const { container } = render(<Fretboard fretCount={12} highlights={[]} shapes={[atNut, atEnd]} />);
    const [minX, , width] = viewBoxOf(container) as [number, number, number];
    const [first, second] = tagsOf(container);
    expect((first?.x as number) - (atNut.label.length * TAG_CHAR_WIDTH) / 2).toBeGreaterThanOrEqual(minX);
    expect((second?.x as number) + (atEnd.label.length * TAG_CHAR_WIDTH) / 2).toBeLessThanOrEqual(minX + width);
  });

  it('stacks tags that would touch on a second row, and never overlaps two tags on one row', () => {
    // C major on strings 6-5-4 with 24 frets: the tags of neighbouring inversions sit close together.
    const shape = (label: string, ...frets: number[]) => ({
      label,
      positions: frets.map((fret, string) => ({ string, fret })),
    });
    const shapes = [
      shape('Posición fundamental', 8, 7, 5),
      shape('Posición fundamental', 20, 19, 17),
      shape('Primera inversión', 12, 10, 10),
      shape('Primera inversión', 24, 22, 22),
      shape('Segunda inversión', 3, 3, 2),
      shape('Segunda inversión', 15, 15, 14),
    ];
    const { container } = render(<Fretboard fretCount={24} highlights={[]} shapes={shapes} />);
    const tags = tagsOf(container);
    expect(tags).toHaveLength(6);
    expect(new Set(tags.map((tag) => tag.y)).size).toBe(2);
    expect(Math.abs(tags[0]!.y - tags.find((tag) => tag.y !== tags[0]!.y)!.y)).toBe(TAG_ROW_HEIGHT);
    for (const a of tags) {
      for (const b of tags) {
        if (a === b || a.y !== b.y) continue;
        expect(Math.abs(a.x - b.x), `${a.text} / ${b.text}`).toBeGreaterThanOrEqual(
          ((a.text.length + b.text.length) * TAG_CHAR_WIDTH) / 2,
        );
      }
    }
  });
});
```

- [ ] **Step 6: Run them to verify they fail**

Run: `npx vitest run src/ui/Fretboard.test.tsx`
Expected: FAIL, 7 failed | 13 passed (20): every new test except "draws no outline and no tag without shapes" fails (no `.shape-outline`, no `.shape-tag`, the viewBox does not change). The 12 older tests pass.

- [ ] **Step 7: Implement the `shapes` prop and the styles**

In `src/ui/Fretboard.tsx` make these seven edits, in this order.

Replace:

```tsx
import { HighlightedPosition } from './highlights';
import { OpenMark } from './voicingState';
```

with:

```tsx
import { HighlightedPosition } from './highlights';
import { PlacedTag, TAG_OFFSET, TAG_ROWS, TAG_ROW_HEIGHT, layoutTags } from './tagLayout';
import { OpenMark } from './voicingState';
```

Replace:

```tsx
const PAD_TOP = 24;
```

with:

```tsx
const PAD_TOP = 24;
// Room for the shape tags (two rows of text above the highest string, see tagLayout.ts); reserved only when shapes are given.
const PAD_TOP_WITH_TAGS = TAG_OFFSET + TAG_ROW_HEIGHT * (TAG_ROWS - 1) + 10;
```

Replace:

```tsx
export interface FretboardProps {
  fretCount: 12 | 24;
  highlights: readonly HighlightedPosition[];
  openMarks?: readonly OpenMark[];
```

with:

```tsx
export interface FretboardShape {
  /** Text tag drawn above the shape. */
  readonly label: string;
  /** Core positions of the shape (0 = lowest string), at least one. */
  readonly positions: readonly { readonly string: number; readonly fret: number }[];
}

export interface FretboardProps {
  fretCount: 12 | 24;
  highlights: readonly HighlightedPosition[];
  /** Shapes drawn as an outline under the dots plus a text tag; the notes themselves come from `highlights`. */
  shapes?: readonly FretboardShape[];
  openMarks?: readonly OpenMark[];
```

Replace:

```tsx
export function Fretboard({ fretCount, highlights, openMarks, onPositionClick }: FretboardProps) {
  const lineX = (fret: number) => fretLineX(fret, fretCount, BOARD_WIDTH);
  const centerX = (fret: number) => noteCenterX(fret, fretCount, BOARD_WIDTH);
  const y = (string: number) => stringY(string, STRING_COUNT, BOARD_HEIGHT);
```

with:

```tsx
export function Fretboard({ fretCount, highlights, shapes, openMarks, onPositionClick }: FretboardProps) {
  const lineX = (fret: number) => fretLineX(fret, fretCount, BOARD_WIDTH);
  const centerX = (fret: number) => noteCenterX(fret, fretCount, BOARD_WIDTH);
  const y = (string: number) => stringY(string, STRING_COUNT, BOARD_HEIGHT);
  const padTop = shapes ? PAD_TOP_WITH_TAGS : PAD_TOP;
  const tags: PlacedTag[] = shapes ? layoutTags(shapes, fretCount, BOARD_WIDTH, -PAD_LEFT, BOARD_WIDTH + PAD_RIGHT) : [];
```

Replace:

```tsx
      viewBox={`${-PAD_LEFT} ${-PAD_TOP} ${BOARD_WIDTH + PAD_LEFT + PAD_RIGHT} ${
        BOARD_HEIGHT + PAD_TOP + PAD_BOTTOM
      }`}
```

with:

```tsx
      viewBox={`${-PAD_LEFT} ${-padTop} ${BOARD_WIDTH + PAD_LEFT + PAD_RIGHT} ${
        BOARD_HEIGHT + padTop + PAD_BOTTOM
      }`}
```

Replace:

```tsx
      {highlights.map(({ string, fret, label, role, marked }) => (
```

with:

```tsx
      {shapes?.map(({ positions }, index) => (
        <path
          key={`outline-${index}`}
          className="shape-outline"
          aria-hidden="true"
          fill="none"
          d={positions
            .map(({ string, fret }, i) => `${i === 0 ? 'M' : 'L'}${centerX(fret)} ${y(string)}`)
            .join(' ')}
        />
      ))}

      {highlights.map(({ string, fret, label, role, marked }) => (
```

Replace:

```tsx
      ))}

      {hitTargets}
```

with:

```tsx
      ))}

      {shapes?.map(({ label, positions }, index) => {
        const tag = tags[index] as PlacedTag;
        const highest = Math.min(...positions.map(({ string }) => y(string)));
        return (
          <text
            key={`tag-${index}`}
            className="shape-tag"
            x={tag.x}
            y={highest - TAG_OFFSET - Math.min(tag.row, TAG_ROWS - 1) * TAG_ROW_HEIGHT}
          >
            {label}
          </text>
        );
      })}

      {hitTargets}
```

In `src/app/styles.css`, add the shape rules right after the `.fretboard .note-dot text` rule (no new colour token; `--accent` and `--panel` already exist):

Replace:

```css
.fretboard .note-dot text {
  fill: #0b1220; font-size: 11px; font-weight: 700; text-anchor: middle; dominant-baseline: central;
}
```

with:

```css
.fretboard .note-dot text {
  fill: #0b1220; font-size: 11px; font-weight: 700; text-anchor: middle; dominant-baseline: central;
}
/* Triad shapes: a translucent rounded band through the three dot centres (stroke only) and a text tag above it. */
.fretboard .shape-outline {
  stroke: var(--accent); stroke-opacity: 0.35; stroke-width: 30; stroke-linejoin: round; stroke-linecap: round;
}
.fretboard .shape-tag {
  fill: var(--accent); stroke: var(--panel); stroke-width: 3; paint-order: stroke;
  font-size: 11px; font-weight: 600; text-anchor: middle; dominant-baseline: central;
}
```

- [ ] **Step 8: Run the tests and check the built CSS**

Run: `npx vitest run src/ui/Fretboard.test.tsx src/ui/tagLayout.test.ts` (expected: PASS, 26 tests: 20 and 6), `npx tsc --noEmit` (expected: no output), `npm test` (expected: 26 files, 681 tests pass).

Run: `npm run build` (expected: `built in ...`, no errors), then check that the new rules survive the build (`dist/` is gitignored):

```bash
node -e "const fs=require('fs');const f=fs.readdirSync('dist/assets').find(n=>n.endsWith('.css'));const c=fs.readFileSync('dist/assets/'+f,'utf8');console.log(['shape-outline','shape-tag'].map(k=>k+':'+c.includes(k)).join(' '))"
```

Expected: `shape-outline:true shape-tag:true`.

- [ ] **Step 9: Commit**

```bash
git add src/ui/tagLayout.ts src/ui/tagLayout.test.ts src/ui/Fretboard.tsx src/ui/Fretboard.test.tsx src/app/styles.css
git commit -m "feat: draw triad shapes with an outline and text tags on the fretboard"
```

---

### Task 3: `TriadExplorer`: dots from shapes, Spanish copy, selectors, empty state

**Files:**
- Create: `src/ui/TriadExplorer.tsx`, `src/ui/TriadExplorer.test.tsx`
- Modify: `src/ui/highlights.ts`, `src/ui/practiceText.ts`, `src/app/styles.css`
- Test: `src/ui/highlights.test.ts`, `src/ui/practiceText.test.ts`

**Interfaces:**
- Consumes: `triadShapes`, `TriadShape`, `TRIAD_STRING_SETS`, `PRACTICE_QUALITIES`, `PRACTICE_INVERSIONS`, `PracticeQuality`, `PracticeInversion`, `rootNameFor`, `MAX_TRIAD_SPAN` (Task 1); `Fretboard`, `FretboardShape` (Task 2); `INVERSION_NAMES`, `QUALITY_NAMES`, `capitalize` (existing in `practiceText.ts`); `DisplayMode`, `HighlightedPosition` (existing in `highlights.ts`).
- Produces: `shapeHighlights(shapes: readonly TriadShape[], mode: DisplayMode): HighlightedPosition[]` in `highlights.ts`; `stringSetLabel(lowestString: number): string` and `emptyShapeText(inversion: PracticeInversion): string` in `practiceText.ts`; `TriadExplorer` with props `{ labelMode: DisplayMode; fretCount: 12 | 24 }` in `TriadExplorer.tsx`. The component renders `<section className="triad-explorer" aria-label="Explorador de tríadas">`, three `.control` blocks with labels `Raíz`, `Tipo de acorde`, `Grupo de cuerdas`, the `Fretboard`, and one `<p className="triad-empty">` per inversion without a shape. Task 4 mounts it.

- [ ] **Step 1: Write the failing tests**

(a) `src/ui/highlights.test.ts`: add the core import and extend the highlights import.

Replace:

```ts
import { getScale } from '../core/scales';
```

with:

```ts
import { triadShapes } from '../core/practice';
import { getScale } from '../core/scales';
```

Replace:

```ts
import { buildLabelMap, computeChordHighlights, computeHighlights } from './highlights';
```

with:

```ts
import { buildLabelMap, computeChordHighlights, computeHighlights, shapeHighlights } from './highlights';
```

and append at the end of the file (`buildChord` is already imported there):

```ts
describe('shapeHighlights', () => {
  // C major on strings 6-5-4: root 8/7/5, first 12/10/10, second 3/3/2.
  const shapes = triadShapes(0, 'maj', 0, 12);

  it('draws one dot per position of every shape, in shape order, lowest string first', () => {
    const dots = shapeHighlights(shapes, 'names');
    expect(dots.map(({ string, fret }) => `${string}:${fret}`)).toEqual([
      '0:8', '1:7', '2:5',
      '0:12', '1:10', '2:10',
      '0:3', '1:3', '2:2',
    ]);
  });

  it('labels the dots by note name, degree or interval of the chord tone', () => {
    expect(shapeHighlights(shapes, 'names').map((d) => d.label)).toEqual(['C', 'E', 'G', 'E', 'G', 'C', 'G', 'C', 'E']);
    expect(shapeHighlights(shapes, 'degrees').map((d) => d.label)).toEqual(['1', '3', '5', '3', '5', '1', '5', '1', '3']);
    expect(shapeHighlights(shapes, 'intervals').map((d) => d.label)).toEqual([
      'J1', 'M3', 'J5', 'M3', 'J5', 'J1', 'J5', 'J1', 'M3',
    ]);
  });

  it('marks as root only the chord root, in every mode', () => {
    for (const mode of ['names', 'degrees', 'intervals'] as const) {
      const roots = shapeHighlights(shapes, mode).filter((d) => d.role === 'root');
      expect(roots.map(({ string, fret }) => `${string}:${fret}`), mode).toEqual(['0:8', '2:10', '1:3']);
    }
  });

  it('uses the Practice spelling and leaves out every other chord note and every ring', () => {
    const dots = shapeHighlights(triadShapes(1, 'maj', 3, 12), 'names');
    expect(new Set(dots.map((d) => d.label))).toEqual(new Set(['Db', 'F', 'Ab']));
    expect(dots).toHaveLength(9);
    expect(dots.some((d) => d.marked)).toBe(false);
    expect(computeChordHighlights(buildChord('C', 'maj').tones, 'names', 12).length).toBeGreaterThan(9);
  });

  it('is empty without shapes', () => {
    expect(shapeHighlights([], 'names')).toEqual([]);
  });
});
```

(b) `src/ui/practiceText.test.ts`: replace the import line

Replace:

```ts
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, markLegend, promptBody, promptTitle } from './practiceText';
```

with:

```ts
import {
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  emptyShapeText,
  markLegend,
  promptBody,
  promptTitle,
  stringSetLabel,
} from './practiceText';
```

and append at the end of the file:

```ts
describe('stringSetLabel', () => {
  it('names the three strings of each set in guitarist numbering, lowest string first', () => {
    expect([0, 1, 2, 3].map(stringSetLabel)).toEqual([
      'Cuerdas 6-5-4',
      'Cuerdas 5-4-3',
      'Cuerdas 4-3-2',
      'Cuerdas 3-2-1',
    ]);
  });
});

describe('emptyShapeText', () => {
  it('names the inversion that has no shape, in lower case', () => {
    expect(emptyShapeText('first')).toBe(
      'Sin forma de hasta 5 trastes para la primera inversión en este grupo de cuerdas.',
    );
    expect(emptyShapeText('root')).toBe(
      'Sin forma de hasta 5 trastes para la posición fundamental en este grupo de cuerdas.',
    );
    expect(emptyShapeText('second')).toBe(
      'Sin forma de hasta 5 trastes para la segunda inversión en este grupo de cuerdas.',
    );
  });
});
```

(c) Create `src/ui/TriadExplorer.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TriadExplorer } from './TriadExplorer';

afterEach(cleanup);

type Mode = 'names' | 'degrees' | 'intervals';

const renderExplorer = (labelMode: Mode = 'names', fretCount: 12 | 24 = 12) =>
  render(<TriadExplorer labelMode={labelMode} fretCount={fretCount} />);

const texts = (container: HTMLElement, selector: string) =>
  [...container.querySelectorAll(selector)].map((node) => node.textContent);
const dotLabels = (container: HTMLElement, selector = '.note-dot text') => new Set(texts(container, selector));
const optionTexts = (select: HTMLElement) => [...select.querySelectorAll('option')].map((option) => option.textContent);
const emptyLines = (container: HTMLElement) => texts(container, '.triad-empty');

describe('TriadExplorer', () => {
  it('starts with C major on strings 6-5-4 and shows its three inversions, each with an outline and a tag', () => {
    const { container, getByLabelText } = renderExplorer();
    expect((getByLabelText('Raíz') as HTMLSelectElement).value).toBe('0');
    expect((getByLabelText('Tipo de acorde') as HTMLSelectElement).value).toBe('maj');
    expect((getByLabelText('Grupo de cuerdas') as HTMLSelectElement).value).toBe('0');
    expect(texts(container, '.shape-tag')).toEqual(['Posición fundamental', 'Primera inversión', 'Segunda inversión']);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(9);
    expect(emptyLines(container)).toEqual([]);
  });

  it('draws only the notes of the shapes, with the chord root in the root colour', () => {
    const { container } = renderExplorer();
    expect(dotLabels(container)).toEqual(new Set(['C', 'E', 'G']));
    expect(texts(container, '.note-dot.root text')).toEqual(['C', 'C', 'C']);
    expect(container.querySelectorAll('.note-ring')).toHaveLength(0);
  });

  it('redraws when the root, the chord type and the string set change', () => {
    const { container, getByLabelText } = renderExplorer();
    const firstOutline = container.querySelector('.shape-outline')?.getAttribute('d');
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'min' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '1' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'A']));
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelector('.shape-outline')?.getAttribute('d')).not.toBe(firstOutline);
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'dim' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F', 'Ab']));
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'majb5' } });
    expect(dotLabels(container)).toEqual(new Set(['D', 'F#', 'Ab']));
  });

  it('spells the root options with the Practice spelling of the chosen type and keeps the pitch class', () => {
    const { container, getByLabelText } = renderExplorer();
    const root = getByLabelText('Raíz') as HTMLSelectElement;
    expect([...root.options].map((option) => option.value)).toEqual(Array.from({ length: 12 }, (_, pc) => String(pc)));
    expect(optionTexts(root)).toEqual(['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);
    fireEvent.change(root, { target: { value: '1' } });
    expect(dotLabels(container)).toEqual(new Set(['Db', 'F', 'Ab']));
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'min' } });
    expect(root.value).toBe('1');
    expect(optionTexts(root)).toEqual(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']);
    expect(dotLabels(container)).toEqual(new Set(['C#', 'E', 'G#']));
  });

  it('offers the chord types and the string sets in Spanish', () => {
    const { getByLabelText } = renderExplorer();
    expect(optionTexts(getByLabelText('Tipo de acorde'))).toEqual([
      'Mayor',
      'Menor',
      'Disminuido',
      'Aumentado',
      'Mayor con 5.ª bemol',
    ]);
    expect(optionTexts(getByLabelText('Grupo de cuerdas'))).toEqual([
      'Cuerdas 6-5-4',
      'Cuerdas 5-4-3',
      'Cuerdas 4-3-2',
      'Cuerdas 3-2-1',
    ]);
  });

  it('labels the dots by degree or interval of the chord', () => {
    const degrees = renderExplorer('degrees');
    expect(dotLabels(degrees.container)).toEqual(new Set(['1', '3', '5']));
    cleanup();
    const intervals = renderExplorer('intervals');
    expect(dotLabels(intervals.container)).toEqual(new Set(['J1', 'M3', 'J5']));
    expect(texts(intervals.container, '.note-dot.root text')).toEqual(['J1', 'J1', 'J1']);
  });

  it('says which inversion has no shape in the visible frets', () => {
    const { container, getByLabelText } = renderExplorer();
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major on strings 6-5-4
    expect(texts(container, '.shape-tag')).toEqual(['Primera inversión', 'Segunda inversión']);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(6);
    expect(emptyLines(container)).toEqual([
      'Sin forma de hasta 5 trastes para la posición fundamental en este grupo de cuerdas.',
    ]);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '2' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'aug' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '1' } }); // D augmented on strings 5-4-3
    expect(emptyLines(container)).toEqual([
      'Sin forma de hasta 5 trastes para la segunda inversión en este grupo de cuerdas.',
    ]);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '9' } });
    fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: 'maj' } });
    fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: '0' } });
    expect(emptyLines(container)).toEqual([]);
  });

  it('shows more shapes on 24 frets than on 12, and finds an inversion that is missing on 12', () => {
    const { container, getByLabelText, rerender } = renderExplorer('names', 12);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(12);
    rerender(<TriadExplorer labelMode="names" fretCount={24} />);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(6);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(18);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major: root position starts at fret 12
    expect(emptyLines(container)).toEqual([]);
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(5);
    rerender(<TriadExplorer labelMode="names" fretCount={12} />);
    expect(emptyLines(container)).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/highlights.test.ts src/ui/practiceText.test.ts src/ui/TriadExplorer.test.tsx`
Expected: FAIL: the five `shapeHighlights` tests and the two `stringSetLabel` / `emptyShapeText` tests fail with `... is not a function` (7 failed | 22 passed), and `TriadExplorer.test.tsx` fails to load: `Cannot find module './TriadExplorer'`.

- [ ] **Step 3: Implement**

(a) `src/ui/highlights.ts`: import the shape type, then add the shared tone label helper and `shapeHighlights`.

Replace:

```ts
import { PitchClass, parseNote, pitchClassOf, preferredNoteName } from '../core/notes';
```

with:

```ts
import { PitchClass, parseNote, pitchClassOf, preferredNoteName } from '../core/notes';
import { TriadShape } from '../core/practice';
```

Replace:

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

with:

```ts
/** Name, degree or interval of a chord tone; degree and interval are relative to the chord root. */
function toneLabel(tone: ChordTone, mode: DisplayMode): string {
  return mode === 'names' ? tone.note : mode === 'degrees' ? tone.degree : tone.interval;
}

/** Every position of each chord tone; the chord root (degree 1) distinguished. Degree and interval labels are relative to the chord root. */
export function computeChordHighlights(
  tones: readonly ChordTone[],
  mode: DisplayMode,
  fretCount: 12 | 24,
): HighlightedPosition[] {
  const result: HighlightedPosition[] = [];
  for (const tone of tones) {
    const label = toneLabel(tone, mode);
    const role: HighlightRole = tone.degree === '1' ? 'root' : 'other';
    for (const { string, fret } of positions(tone.pitchClass, fretCount)) {
      result.push({ string, fret, label, role });
    }
  }
  return result;
}

/** Only the notes of the given triad shapes, one dot per position; the chord root (degree 1) distinguished. */
export function shapeHighlights(shapes: readonly TriadShape[], mode: DisplayMode): HighlightedPosition[] {
  return shapes.flatMap((shape) =>
    shape.positions.map(({ string, fret }, slot): HighlightedPosition => {
      const tone = shape.tones[slot] as ChordTone;
      return { string, fret, label: toneLabel(tone, mode), role: tone.degree === '1' ? 'root' : 'other' };
    }),
  );
}
```

(b) `src/ui/practiceText.ts`: extend the imports (and add the `STRING_COUNT` constant), then append the two functions at the end of the file.

Replace:

```ts
import { PracticeInversion, PracticePrompt, PracticeQuality } from '../core/practice';
```

with:

```ts
import { MAX_TRIAD_SPAN, PracticeInversion, PracticePrompt, PracticeQuality } from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';

const STRING_COUNT = STANDARD_GUITAR.strings.length;
```

Append at the end of the file:

```ts
/** "Cuerdas 6-5-4": the three strings of an adjacent-string set (core index of its lowest string), guitarist numbering, lowest string first. */
export function stringSetLabel(lowestString: number): string {
  const numbers = [0, 1, 2].map((slot) => STRING_COUNT - lowestString - slot);
  return `Cuerdas ${numbers.join('-')}`;
}

/** "Sin forma de hasta 5 trastes para la primera inversión en este grupo de cuerdas." */
export function emptyShapeText(inversion: PracticeInversion): string {
  return `Sin forma de hasta ${MAX_TRIAD_SPAN + 1} trastes para la ${INVERSION_NAMES[inversion]} en este grupo de cuerdas.`;
}
```

(c) Create `src/ui/TriadExplorer.tsx`:

```tsx
import { useMemo, useState } from 'react';
import { PitchClass } from '../core/notes';
import {
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticeQuality,
  TRIAD_STRING_SETS,
  rootNameFor,
  triadShapes,
} from '../core/practice';
import { Fretboard, FretboardShape } from './Fretboard';
import { DisplayMode, shapeHighlights } from './highlights';
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, emptyShapeText, stringSetLabel } from './practiceText';

const ROOTS: readonly PitchClass[] = Array.from({ length: 12 }, (_, pitchClass) => pitchClass);

export interface TriadExplorerProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
}

/** Reference screen: the three inversions of one triad on one set of adjacent strings, drawn together. */
export function TriadExplorer({ labelMode, fretCount }: TriadExplorerProps) {
  const [root, setRoot] = useState<PitchClass>(0);
  const [quality, setQuality] = useState<PracticeQuality>('maj');
  const [stringSet, setStringSet] = useState<number>(TRIAD_STRING_SETS[0] as number);

  const shapes = useMemo(() => triadShapes(root, quality, stringSet, fretCount), [root, quality, stringSet, fretCount]);
  const highlights = useMemo(() => shapeHighlights(shapes, labelMode), [shapes, labelMode]);
  const boardShapes = useMemo(
    (): FretboardShape[] =>
      shapes.map((shape) => ({ label: capitalize(INVERSION_NAMES[shape.inversion]), positions: shape.positions })),
    [shapes],
  );
  const missing = PRACTICE_INVERSIONS.filter((inversion) => !shapes.some((shape) => shape.inversion === inversion));

  return (
    <section className="triad-explorer" aria-label="Explorador de tríadas">
      <div className="controls">
        <div className="control">
          <label htmlFor="triad-root-select">Raíz</label>
          <select
            id="triad-root-select"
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
          <label htmlFor="triad-quality-select">Tipo de acorde</label>
          <select
            id="triad-quality-select"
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
        <div className="control">
          <label htmlFor="triad-set-select">Grupo de cuerdas</label>
          <select
            id="triad-set-select"
            value={stringSet}
            onChange={(event) => setStringSet(Number(event.target.value))}
          >
            {TRIAD_STRING_SETS.map((lowestString) => (
              <option key={lowestString} value={lowestString}>
                {stringSetLabel(lowestString)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Fretboard fretCount={fretCount} highlights={highlights} shapes={boardShapes} />

      {missing.map((inversion) => (
        <p key={inversion} className="triad-empty">
          {emptyShapeText(inversion)}
        </p>
      ))}
    </section>
  );
}
```

(d) `src/app/styles.css`: add the layout rules after the `.practice-settings label` rule (no new token):

Replace:

```css
.practice-settings label { display: flex; align-items: center; gap: 6px; }
```

with:

```css
.practice-settings label { display: flex; align-items: center; gap: 6px; }

.triad-explorer { display: grid; gap: 16px; }
.triad-explorer .controls { margin-bottom: 0; }
.triad-empty { margin: 0; color: var(--muted); }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/highlights.test.ts src/ui/practiceText.test.ts src/ui/TriadExplorer.test.tsx` (expected: PASS, 37 tests: 22, 7 and 8), `npx tsc --noEmit` (expected: no output), `npm test` (expected: 27 files, 696 tests pass).

- [ ] **Step 5: Commit**

```bash
git add src/ui/highlights.ts src/ui/highlights.test.ts src/ui/practiceText.ts src/ui/practiceText.test.ts src/ui/TriadExplorer.tsx src/ui/TriadExplorer.test.tsx src/app/styles.css
git commit -m "feat: add the triad explorer screen"
```

---

### Task 4: Fifth tab "Tríadas" in `App` and the Spanish guard

**Files:**
- Modify: `src/app/App.tsx`
- Test: `src/app/App.test.tsx`, `src/app/spanish.test.tsx`

**Interfaces:**
- Consumes: `TriadExplorer` (Task 3); in `App` the existing `mode` (label mode) and `fretCount` state and `LabelModeControl`.
- Produces: `Tab` gains `'triads'`; the tablist gets a fifth `role="tab"` button `Tríadas` after `Práctica`; the label-mode control now also shows on this tab; `{tab === 'triads' && <TriadExplorer labelMode={mode} fretCount={fretCount} />}`.

- [ ] **Step 1: Write the failing tests**

(a) `src/app/App.test.tsx`: append at the end of the file (a new top-level `describe`; the file already imports `cleanup`, `fireEvent`, `render`, `afterEach`, `describe`, `expect`, `it`):

```tsx
describe('App triad explorer', () => {
  it('adds "Tríadas" as the fifth tab, after the four that already existed', () => {
    const { getAllByRole } = render(<App />);
    expect(getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Notas y escalas',
      'Detector de acordes',
      'Explorador de tonalidad',
      'Práctica',
      'Tríadas',
    ]);
  });

  it('opens the explorer with the three inversions of C major and the shared label and fret controls', () => {
    const { container, getByRole, getByLabelText, queryByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expect(getByRole('tab', { name: 'Tríadas' }).getAttribute('aria-selected')).toBe('true');
    expect(
      [...container.querySelectorAll('.shape-tag')].map((tag) => tag.textContent),
    ).toEqual(['Posición fundamental', 'Primera inversión', 'Segunda inversión']);
    expect(container.querySelectorAll('.note-dot')).toHaveLength(9);
    expect(getByLabelText('Raíz')).toBeTruthy();
    expect(getByLabelText('Tipo de acorde')).toBeTruthy();
    expect(getByLabelText('Grupo de cuerdas')).toBeTruthy();
    expect(getByLabelText('Etiquetas')).toBeTruthy();
    expect(getByLabelText('Trastes')).toBeTruthy();
    expect(queryByLabelText('Nota raíz')).toBeNull();
    expect(container.querySelectorAll('.fretboard .hit')).toHaveLength(0);
  });

  it('follows the label mode and the fret count chosen in the app', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.change(getByLabelText('Etiquetas'), { target: { value: 'degrees' } });
    expect(
      new Set([...container.querySelectorAll('.note-dot text')].map((t) => t.textContent)),
    ).toEqual(new Set(['1', '3', '5']));
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(3);
    fireEvent.change(getByLabelText('Trastes'), { target: { value: '24' } });
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(6);
    expect(container.querySelectorAll('.fret-number')).toHaveLength(24);
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect((getByLabelText('Etiquetas') as HTMLSelectElement).value).toBe('degrees');
    expect((getByLabelText('Trastes') as HTMLSelectElement).value).toBe('24');
  });

  it('leaves the other tabs as they were', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expect(container.querySelectorAll('.shape-tag, .shape-outline, .triad-explorer')).toHaveLength(0);
    expect(getByLabelText('Cuerda 5 (A), traste 3')).toBeTruthy();
    fireEvent.click(getByRole('tab', { name: 'Notas y escalas' }));
    expect(getByLabelText('Nota raíz')).toBeTruthy();
    expect(container.querySelectorAll('.shape-outline')).toHaveLength(0);
  });
});
```

(b) `src/app/spanish.test.tsx`: add the new tab scans right before `const OLD_ENGLISH = [` (a new top-level `describe`; it uses `expectNoEnglish`, `App`, `fireEvent`, `render` already in the file):

```tsx
describe('the triad explorer tab is in Spanish', () => {
  it('has no English words in the tab, for every chord type, string set, label mode and fret count', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    expectNoEnglish(container, 'triad tab (default)');
    for (const fretCount of ['12', '24']) {
      fireEvent.change(getByLabelText('Trastes'), { target: { value: fretCount } });
      for (const mode of ['names', 'degrees', 'intervals']) {
        fireEvent.change(getByLabelText('Etiquetas'), { target: { value: mode } });
        for (const quality of ['maj', 'min', 'dim', 'aug', 'majb5']) {
          fireEvent.change(getByLabelText('Tipo de acorde'), { target: { value: quality } });
          for (const set of ['0', '1', '2', '3']) {
            fireEvent.change(getByLabelText('Grupo de cuerdas'), { target: { value: set } });
            expectNoEnglish(container, `triad tab, ${fretCount} frets, ${mode}, ${quality}, set ${set}`);
          }
        }
      }
    }
  });

  it('has no English words in the empty-state line of an inversion without a shape', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Tríadas' }));
    fireEvent.change(getByLabelText('Raíz'), { target: { value: '5' } }); // F major on strings 6-5-4 has no root position on 12 frets
    expect(container.querySelectorAll('.triad-empty')).toHaveLength(1);
    expectNoEnglish(container, 'triad tab (empty state)');
  });
});
```

and extend the two self-check lists. In the `SPANISH` array:

Replace:

```ts
  'Ejercicio de práctica', 'Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).',
];
```

with:

```ts
  'Ejercicio de práctica', 'Círculo rosa: la tríada pedida (cuerdas 3, 2 y 1).',
  'Raíz', 'Tipo de acorde', 'Grupo de cuerdas', 'Cuerdas 6-5-4', 'Explorador de tríadas', 'Mayor con 5.ª bemol',
  'Sin forma de hasta 5 trastes para la primera inversión en este grupo de cuerdas.',
];
```

In the `OLD_ENGLISH` array:

Replace:

```ts
  'Augmented chord',
];
```

with:

```ts
  'Augmented chord',
  'Triad explorer', 'Chord type', 'String set', 'Strings 6-5-4',
  'No shape within 5 frets for the first inversion on this string set.',
];
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/app/App.test.tsx src/app/spanish.test.tsx`
Expected: FAIL, 6 failed | 145 passed (151): the four `App triad explorer` tests and the two `the triad explorer tab is in Spanish` tests fail with `Unable to find an accessible element with the role "tab" and name "Tríadas"` (the tab-list test fails because it sees four tabs). The new self-check entries pass at once because they only test the guard regular expression.

- [ ] **Step 3: Implement**

In `src/app/App.tsx` make these five edits.

Replace:

```tsx
import { PracticePanel } from '../ui/PracticePanel';
```

with:

```tsx
import { PracticePanel } from '../ui/PracticePanel';
import { TriadExplorer } from '../ui/TriadExplorer';
```

Replace:

```tsx
type Tab = 'notes' | 'chords' | 'key' | 'practice';
```

with:

```tsx
type Tab = 'notes' | 'chords' | 'key' | 'practice' | 'triads';
```

Replace:

```tsx
          Práctica
        </button>
      </div>
```

with:

```tsx
          Práctica
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'triads'}
          onClick={() => setTab('triads')}
        >
          Tríadas
        </button>
      </div>
```

Replace:

```tsx
        {(tab === 'key' || tab === 'practice') && (
```

with:

```tsx
        {(tab === 'key' || tab === 'practice' || tab === 'triads') && (
```

Replace:

```tsx
      {tab === 'practice' && <PracticePanel labelMode={mode} fretCount={fretCount} />}
```

with:

```tsx
      {tab === 'practice' && <PracticePanel labelMode={mode} fretCount={fretCount} />}

      {tab === 'triads' && <TriadExplorer labelMode={mode} fretCount={fretCount} />}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/app/App.test.tsx src/app/spanish.test.tsx` (expected: PASS, 151 tests: 20 and 131), `npx tsc --noEmit` (expected: no output), `npm test` (expected: 27 files, 714 tests pass), `npm run build` (expected: `built in ...` with no errors).

- [ ] **Step 5: Commit**

```bash
git add src/app/App.tsx src/app/App.test.tsx src/app/spanish.test.tsx
git commit -m "feat: add the Tríadas tab to the app"
```

---

### Task 5: Documentation and owner acceptance

**Files:**
- Modify: `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-triad-explorer-design.md`, `docs/superpowers/plans/2026-10-20-triad-explorer.md` (Progress log)

**Interfaces:**
- Consumes: the final suite numbers from Task 4 (27 files / 714 tests).
- Produces: an up-to-date handoff for the next session. No code.

- [ ] **Step 1: Update `docs/superpowers/STATUS.md`**

Apply these replacements (each `old` text occurs exactly once in the file; `old` is on the left, `new` replaces it).

1. Replace:

```text
Written: 2026-10-19; updated 2026-10-20 on branch `feat/practice-triad-marking` (the top of the branch stack, so it contains everything built).
```

   with:

```text
Written: 2026-10-19; updated 2026-10-20 on branch `feat/triad-explorer` (the top of the branch stack, so it contains everything built).
```

2. Replace:

```text
Current state on `feat/practice-triad-marking`: 25 test files, 650 tests pass (`feat/practice` had 599);
```

   with:

```text
Current state on `feat/triad-explorer`: 27 test files, 714 tests pass (`feat/practice-triad-marking` had 650);
```

3. Replace:

```text
| 7 | `feat/practice-triad-marking` | (this branch) |
```

   with:

```text
| 7 | `feat/practice-triad-marking` | `859c035` |
```

4. Replace:

```text
merge in stack order (1 -> 7) into `main`
```

   with:

```text
merge in stack order (1 -> 8) into `main`
```

5. Replace:

```text
settings as checkboxes (never empty, apply to the next prompt).
```

   with:

```text
settings as checkboxes (never empty, apply to the next prompt).
- **Tríadas:** reference screen. Pick a root (12 notes, spelled like Práctica), a chord type (the five Práctica types) and a string set (6-5-4, 5-4-3, 4-3-2, 3-2-1); the three inversions of the closed triad are drawn together on the fretboard, each with a translucent outline band and a text tag (`Posición fundamental`, `Primera inversión`, `Segunda inversión`); only those notes are drawn, the chord root in orange. It follows the global label mode and the 12/24 fret selector (on 24 frets every shape repeats an octave higher). An inversion with no shape in the visible frets gets a line under the board. The three selectors reset when you leave the tab.
```

6. Replace:

```text
- Theory text is generated by the assistant as rules of thumb;
```

   with:

```text
- Triad explorer: the shapes are exactly the ones Práctica can ask for (same rules, same code: `triadShapes` and `triadVoicing` share one enumeration), so the two tabs always agree; 58 of the 720 (root, type, string set, inversion) combinations have no shape in the first 12 frets (all of them have one on 24 frets). Shapes are told apart by outline and text tag, not by colour; no new colour token.
- Theory text is generated by the assistant as rules of thumb;
```

7. Replace:

```text
`practice-triad-marking-design`.
```

   with:

```text
`practice-triad-marking-design`, `triad-explorer-design` (section 9 holds the amendments made while planning).
```

8. Replace:

```text
`practice`, `practice-triad-marking`. Each ends
```

   with:

```text
`practice`, `practice-triad-marking`, `triad-explorer`. Each ends
```

9. Replace:

```text
5. Decide how to integrate the seven branches into `main` (merge in order, or PRs).
```

   with:

```text
5. Decide how to integrate the eight branches into `main` (merge in order, or PRs).
```

10. Replace:

```text
do the voicings feel right on the guitar (every shape spans at most 5 frets)?
```

   with:

```text
do the voicings feel right on the guitar (every shape spans at most 5 frets)?
8. Run `npm run dev`, open "Tríadas" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-triad-explorer.md` (outline band, tags, root colour, empty-state line, 24 frets), then answer questions 20-25 in section 9.
```

11. Replace:

```text
3. Triad explorer from the owner's course videos: triads on adjacent string sets (6-5-4, 5-4-3, 4-3-2, 3-2-1) with root position, first and second inversion shown on the neck. The videos are not in the repo
```

   with:

```text
3. Triad explorer: built on `feat/triad-explorer` (the "Tríadas" tab). Not built: showing one inversion only, the interval list under the board, exercises and saved progress. The videos are not in the repo
```

12. Replace:

```text
19. Resolved: the pink ring on string 6 touching the fret numbers was fixed by moving the numbers down (`FRET_NUMBER_Y_OFFSET = 26`). No decision needed.
```

   with:

```text
19. Resolved: the pink ring on string 6 touching the fret numbers was fixed by moving the numbers down (`FRET_NUMBER_Y_OFFSET = 26`). No decision needed.
20. Triad explorer: root names follow the Práctica spelling (fewest accidentals, so the spelling depends on the chord type: the root of pitch class 1 is `Db` for major and augmented but `C#` for the other types; pitch class 3 is `Eb` except `D#` for diminished; pitch class 6 is `F#` except `Gb` for augmented). Do you prefer the other spelling for some roots?
21. Triad explorer: are the tags readable when two shapes sit close together? On 24 frets tags that would touch go on a second row (235 of the 240 chord and string-set combinations need it).
22. Triad explorer: the outline is a translucent band 30 units wide through the three notes, not a thin line. Readable, or prefer a thin line or another colour (`--accent` is used)?
23. Triad explorer: do you want the interval list of the triad (for example `R, 3, 5`) as text under the board?
24. Triad explorer: when no shape fits in the visible frets the line says "Sin forma de hasta 5 trastes para la ... en este grupo de cuerdas." (spec wording), even if the same inversion exists higher on the 24-fret neck (58 of 720 combinations). Add "en los primeros 12 trastes" or similar?
25. Triad explorer: root, type and string set reset when you leave the tab (Práctica behaves the same; the key explorer keeps its selection). Keep them in the app state instead?
```

13. Replace:

```text
1. `git switch feat/practice-triad-marking` and `git pull`; run `npm test` to confirm the baseline (25 files / 650 tests).
```

   with:

```text
1. `git switch feat/triad-explorer` and `git pull`; run `npm test` to confirm the baseline (27 files / 714 tests).
```

14. Replace:

```text
| 25 / 650 |

Integration is undecided.
```

   with:

```text
| 25 / 650 |
| 8 | `feat/triad-explorer` | (this branch) | Tríadas tab: pick a root, a chord type and a string set and see the three inversions of the closed triad at once, each with an outline and a text tag; the shapes come from the same enumeration as the Práctica voicing (`triadShapes`) | 27 / 714 |

Integration is undecided.
```

- [ ] **Step 2: Add section 9 to the spec**

Append this block at the end of `docs/superpowers/specs/2026-10-20-triad-explorer-design.md` (after section 8):

```md
## 9. Amendments made while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-triad-explorer.md` and checked by running the algorithm on the real code. None changes a rule of section 2 or 4.

- **Outline.** Drawn as a translucent rounded band 30 units wide (`stroke` only, `--accent` at 35% opacity, `fill="none"`) along the path through the three dot centres, under the dots. It is a stroke, as section 5 asks; it is a band rather than a hairline so that a shape reads as one group.
- **Tags.** Placed above the highest string of the set (24 units above its centre), centred on the mean x of the three dots and pulled inside the drawing. On 12 frets they never touch. On 24 frets 235 of the 240 (root, type, string set) combinations have tags that would touch on one row (the board is compressed above fret 12), so a tag that would touch the one before it goes on a second row 16 units higher (`layoutTags`, `src/ui/tagLayout.ts`). `Fretboard` reserves the extra room above the board only when `shapes` is passed, so the other tabs keep their exact size.
- **Single source for copy.** `stringSetLabel` and `emptyShapeText` live in `practiceText.ts`; `shapeHighlights` lives in `highlights.ts`; `TriadExplorer` only composes them.
- **Shape ordering tie-break.** Within an inversion shapes are ordered by lowest fret, then highest fret, then the frets of the lowest and the middle string (a total order, so the output never depends on enumeration order).
- **Measured on the real code.** Every one of the 623 Práctica voicings is among `triadShapes` for the same root, type and string set. Over the 720 (root, type, string set, inversion) combinations: 58 have no shape within 12 frets (all of them have one within 24), none has no shape within 24, 2 have two shapes within 12 (an all-open shape and its octave: E minor first inversion on strings 3-2-1, G major second inversion on strings 4-3-2) and 662 have two or more within 24 (2 have three).
- **Empty-state line.** The wording of section 6 is unchanged. It appears whenever the visible frets hold no shape of that inversion, so on a 12-fret board it can appear for an inversion that exists higher on the neck (owner question 24 in `STATUS.md`).
- **State.** The three selectors are local state of `TriadExplorer`, so they reset when the tab is left (like Práctica).
```

- [ ] **Step 3: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row below it per task, using the real commit hashes from `git log --oneline -5`:

```text
| 2026-10-20 | Task 1 | done (<hash>) | shared enumeration, triadShapes, TRIAD_STRING_SETS; suite 25 files / 667 tests |
| 2026-10-20 | Task 2 | done (<hash>) | tag layout and Fretboard shapes (outline, tags); suite 26 / 681 |
| 2026-10-20 | Task 3 | done (<hash>) | shapeHighlights, Spanish copy helpers, TriadExplorer; suite 27 / 696 |
| 2026-10-20 | Task 4 | done (<hash>) | fifth tab "Tríadas", Spanish guard; suite 27 / 714 |
| 2026-10-20 | Task 5 | done (this commit) | STATUS.md, spec amendments; owner acceptance pending |
```

- [ ] **Step 4: Full verification**

Run: `npm test` (expected: 27 files, 714 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (only the three docs files modified).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-20-triad-explorer-design.md docs/superpowers/plans/2026-10-20-triad-explorer.md
git commit -m "docs: record triad explorer state and owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. `npm run dev`, open "Tríadas". With the defaults (C, Mayor, Cuerdas 6-5-4, 12 frets) you see three shapes, each with a blue band behind its three notes and a tag above it: `Segunda inversión` near fret 3, `Posición fundamental` near fret 7, `Primera inversión` near fret 10. Only 9 notes are drawn; the three C notes are orange, the others green.
2. Play each shape: the bottom note is the root in `Posición fundamental`, the third in `Primera inversión`, the fifth in `Segunda inversión`, always on three adjacent strings and within 5 frets.
3. Is the band readable (does not hide the strings so much that the board looks blurred) and are the tags readable? Switch to 24 frets: every shape repeats an octave higher and tags that would touch move to a second row; report any tag that is cramped or cut off.
4. Choose root F with Mayor on Cuerdas 6-5-4 on 12 frets: the line `Sin forma de hasta 5 trastes para la posición fundamental en este grupo de cuerdas.` appears under the board and only two shapes are drawn; on 24 frets the line disappears and a root position shows near fret 12. Does that wording mislead (STATUS question 24)?
5. Change the chord type and the string set: the shapes redraw (try Disminuido on Cuerdas 5-4-3, Aumentado on Cuerdas 5-4-3, Cuerdas 3-2-1). Change the label mode (names, degrees, intervals): the dots follow. Check the root spellings (for example Db with Mayor, C# with Menor) against your course (STATUS question 20).
6. Compare a few shapes with the course videos: do the three inversions sit where the teacher shows them? Report any shape you would play differently and answer questions 20-25 in `STATUS.md`.

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-20 | Plan | written | Baseline on feat/triad-explorer: 25 test files, 650 tests passing |
| 2026-10-20 | Task 1 | done (9912cf2) | shared enumeration, triadShapes, TRIAD_STRING_SETS; suite 25 files / 667 tests |
| 2026-10-20 | Task 2 | done (ee66a55) | tag layout and Fretboard shapes (outline, tags); suite 26 / 681 |
| 2026-10-20 | Task 3 | done (39c78fc) | shapeHighlights, Spanish copy helpers, TriadExplorer; suite 27 / 696 |
| 2026-10-20 | Task 4 | done (ff3da84) | fifth tab "Tríadas", Spanish guard; suite 27 / 714 |
| 2026-10-20 | Task 5 | done (this commit) | STATUS.md, spec amendments; owner acceptance pending |

### Rulings made during planning

- **Five tasks, not four.** The spec's suggested split put the component and the App wiring together; they are separate here because a reviewer can approve the screen and reject the wiring (or the reverse), and the Spanish guard belongs with the wiring.
- **Refactor first, with a frozen test.** Task 1 adds a characterization test (fingerprint `d7691719`) and runs it green before touching `triadVoicing`, because the existing tests never exercise the tie-break. Cost if wrong: none (an extra test).
- **Outline is a translucent band 30 units wide**, not a hairline: it reads as one group around three notes, still stroke only, `--accent` at 35% opacity. Cost if wrong: one CSS rule (owner question 22).
- **Tag position.** Above the highest string of the set (24 units), not in a fixed strip above the board, so each tag stays near its shape. Cost if wrong: two constants in `tagLayout.ts`.
- **Two tag rows, estimated widths.** jsdom cannot measure text, so the layout assumes 6.5 units per character of 11 px text (a 6-unit gap absorbs a few percent of error). Cost if wrong: one constant; a browser check is in the owner checklist.
- **Shapes without a tab-level state in `App`.** The selectors are local to `TriadExplorer`, as the spec says, so they reset when the tab is left (like Práctica). Cost if wrong: lift three `useState`s into `App` (owner question 25).
- **Empty-state wording kept as in the spec** even though it can show on a 12-fret board for an inversion that exists on 24 frets (owner question 24).

### Questions for the owner

1. Root spelling (`Db` / `C#` ...): keep the Práctica spelling or change some roots? (STATUS 20)
2. Are the tags readable when two shapes sit close together (second row on 24 frets)? (STATUS 21)
3. Is the outline band readable, or prefer a thin line or another colour? (STATUS 22)
4. Do you want the interval list of the triad (for example `R, 3, 5`) under the board? (STATUS 23)
5. Reword the empty-state line to say "en los primeros 12 trastes"? (STATUS 24)
6. Keep the selections when you leave the tab? (STATUS 25)

### Deferred minors (not planned)

- `Fretboard.tsx` now has three layers of optional drawing (open marks, shapes, rings); if it grows again, split the layers into small components.
- Tag widths are an estimate; a measured width (`getComputedTextLength`) would need a browser test.
- The outline is `aria-hidden` and the tags are plain SVG text; screen readers get no grouping of the three notes of a shape.
- `triadShapes` rebuilds the chord on every call (`rootNameFor` builds up to three chords); negligible for a handful of calls per redraw, and the explorer memoizes.
- No keyboard roving focus and no interval list under the board (out of scope in the spec).
