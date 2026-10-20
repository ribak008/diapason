# Practice String Sets and Click Answers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the Práctica tab, let the owner limit the prompts to the string sets of the course (6-5-4, 5-4-3, 4-3-2, 3-2-1) and answer by clicking the three notes of the triad on the fretboard and pressing "Comprobar", instead of grading herself with "Acerté / Fallé".

**Architecture:** The pure core (`src/core/practice.ts`) gains `stringSets` in `PracticeSettings`, `promptStringSet` (the string set of a prompt's voicing), a string-set filter inside `generatePrompt`, and `checkAnswer`, which accepts exactly the positions of one `triadShapes` shape of the prompt's inversion whose root slot lies on the prompt's string. `PracticePanel` gets a "Grupo de cuerdas" checkbox group, passes `onPositionClick` to the existing `Fretboard` hit targets while the prompt is not locked, draws the marked notes as plain dots without a label, scores the first check (or the reveal) of each prompt, and shows a `role="status"` line; the Spanish sentences live in `practiceText.ts`.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-20-practice-clicks-design.md` (approved by the owner on 2026-10-20; it amends `2026-10-19-practice-design.md` and `2026-10-19-practice-triad-marking-design.md` and reuses `triadShapes` from `2026-10-20-triad-explorer-design.md`). Read `docs/superpowers/STATUS.md` for conventions and process. Section 9 of the spec (added in Task 4) records what this plan found while checking the algorithm.

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root. Work branch: `feat/practice-clicks` (based on `feat/chord-builder`). Do not switch branches. Do not push.
- Baseline before this plan: **29 test files / 823 tests passing**, `npx tsc --noEmit` clean, `npm run build` ok (STATUS.md still says 822; one test was added after it was written). Expected totals after each task (computed by applying this plan to a scratch copy of the project and running the suite, `tsc` and the build after every task): Task 1 = 29 files / 852 tests, Task 2 = 29 / 855, Task 3 = 29 / 876, Task 4 = 29 / 876 (docs only). Per file: `src/core/practice.test.ts` 110 -> 139, `src/ui/PracticePanel.test.tsx` 15 -> 18 -> 32, `src/ui/practiceText.test.ts` 7 -> 8, `src/app/spanish.test.tsx` 145 -> 150, `src/app/App.test.tsx` 25 -> 26. Between commits the suite is green (Task 1 runs `tsc` clean as well: the old tests get the new `stringSets` field in the same commit).
- **Code, identifiers, comments, test titles, commit messages and docs stay in English.** Text a person sees is neutral Spanish with impersonal or "tú" forms, never voseo (the owner is Chilean), copied character for character from spec section 6: legend `Grupo de cuerdas`; options `Cuerdas 6-5-4`, `Cuerdas 5-4-3`, `Cuerdas 4-3-2`, `Cuerdas 3-2-1` (produced by the existing `stringSetLabel`); instruction `Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».`; correct `Correcto.`; incorrect `Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».`; button `Comprobar`. The buttons `Acerté` and `Fallé` disappear. The no-English guard (`src/app/spanish.test.tsx`) must keep passing.
- Core string index stays 0 = lowest string (see `src/core/tuning.ts`); the number shown to people is `6 - stringIndex` (string 1 = thinnest). `TRIAD_STRING_SETS = [0, 1, 2, 3]` holds the lowest core string index of each set (set 0 is strings 6-5-4, set 3 is strings 3-2-1). `PracticeSettings.stringSets` holds the enabled values of that list.
- Core rules (spec section 4): `generatePrompt` throws on an empty `stringSets`, like the other two lists, and accepts a prompt only if `promptStringSet(prompt)` is defined and enabled (the drawing, the redraw limit and the deterministic scan share one acceptance test). `checkAnswer(prompt, clicks, fretCount)` is `correct: true` only for exactly three distinct positions that, as a set, equal the positions of a `triadShapes(rootPitchClass, quality, lowestString, fretCount)` shape of the prompt's inversion, where `lowestString = prompt.stringIndex - (root slot of the inversion)`; click order is irrelevant. Pitch classes and their order are strict; the zone of the neck is free within the visible frets. `isPlayable`, `triadVoicing`, `triadShapes` and `MAX_TRIAD_SPAN = 4` do not change.
- UI rules (spec sections 2 and 5): up to three marked notes (a click on a marked note unmarks it, a fourth click is ignored), drawn as plain dots with an empty label whatever the label mode; "Comprobar" is enabled only with exactly three marked notes; the first "Comprobar" of a prompt counts as a hit or a miss, retrying adds nothing, "Mostrar respuesta" before any check counts as a miss, a reveal after a check adds nothing; "Mostrar respuesta" draws the existing answer (all chord notes, pink rings, legend) and clears the marked notes; after a correct check clicking and "Comprobar" are disabled until "Siguiente"; "Siguiente" clears the marked notes and the result. "Aciertos: X de Y" stays. **No new colour token.** Práctica stays triads-only (owner decision, 2026-10-20).
- Strict TDD: write the failing tests, see them fail for the expected reason, implement, see them pass. Test commands: `npx vitest run <file>`, `npx tsc --noEmit`, `npm test`, `npm run build`. DOM tests start with `// @vitest-environment jsdom` and call `afterEach(cleanup)` (already true in the files edited here).
- Commits: conventional, one per task, **no `Co-Authored-By` and no AI attribution** (this overrides any default attribution instruction). Avoid bulk `sed` rewrites of test files. `src/core/practice.ts`, `src/app/styles.css` and `docs/superpowers/STATUS.md` do not use plain LF endings; make every edit with the Edit tool (it matches multi-line text there), never rewrite those files whole. `src/ui/PracticePanel.tsx` is the one file this plan replaces whole.
- Scratch scripts go in the session scratchpad, never inside the project.

## Review Focus

The failure modes the spec implies that are most likely to bite, most likely first. Each one has a pinning test in the task named at the end of its line.

1. **Open strings.** The owner must be able to click an open string. The `Fretboard` hit targets include fret 0 (a 28-unit-wide area centred on the open column, `OPEN_COLUMN_X = -24`), and a note at fret 0 is drawn at `noteCenterX(0, ...)`, the same column, so the marked dot appears where the click landed. The check wants an open string at fret 0, and fret 12 only when the whole shape still fits (it does for the two all-open prompts). Pinned by "accepts an open string clicked in the open column" (Task 3) and the two open-string `checkAnswer` tests (Task 1).
2. **The board shrinks from 24 to 12 frets with notes already marked beyond fret 12.** Those notes are invisible but would still count towards the three and be sent to `checkAnswer`, so "Comprobar" would be enabled for a board that shows fewer than three notes. The panel filters the marks by the visible frets and drops the hidden ones on the next click. Pinned by "hides the notes beyond the visible frets when the board shrinks and drops them on the next click", "checks against the fret count of the board" and the App test of the fret count (all Task 3).
3. **Scoring and stale results.** The first check or the reveal of a prompt counts once; a retry after a miss, a repeated "Comprobar" and a reveal after a check add nothing; an old "Incorrecto" must not stay on screen after the owner changes the notes or reveals the answer; a fourth ignored click must not clear a result that still applies. Pinned by the scoring tests, "says "Incorrecto" ...", "does not change the result when a fourth click is ignored" and "clears the marked notes on "Mostrar respuesta" ..." (Task 3).
4. **A valid-looking answer that is not the prompt.** The right three note names on the right strings but with another bass note, a valid triad with the root on another string, a note one octave away on the wrong place, repeated positions, two or four clicks: all must be incorrect, while the octave copy (24 frets) and the second all-open shape (fret 12) are correct. Pinned by the `checkAnswer` tests and the sweep over all 623 playable prompts (Task 1).
5. **A string-set filter that never terminates or starves.** With one set, one type and one inversion the redraw loop often misses (8 acceptable prompts out of 72 in the narrowest case) and the deterministic scan must still find an acceptable prompt different from the previous one. Pinned by the 15-combination sweep with fixed and constant random sources, by the playable-count test (at least 8 of 12 for every type, inversion and set) (Task 1), and by "applies a changed string set to the NEXT prompt and skips prompts on the disabled sets" (Task 2).

### Sweep results (a wider scratch version of the Task 1 tests, run on a scratch copy of the project)

- **Playable prompts per string set.** 623 of the 1080 candidate prompts have a voicing; by string set (6-5-4, 5-4-3, 4-3-2, 3-2-1) they are 152, 152, 160 and 159. For every quality and inversion each set keeps between 8 and 12 of its 12 prompts (minimum 8: diminished and major-flat-5 root position on 6-5-4 and 5-4-3), so the spec's "at least 8 of 12" holds and the scan always finds a prompt, even one different from the previous.
- **`generatePrompt` terminates and respects the sets.** 15 non-empty combinations of sets x 5 qualities x 3 inversions x 7 constant random sources (0, 0.1, 0.25, 0.5, 0.75, 0.9, 0.9999999) with and without a previous prompt, plus seeded runs of 40 and 300 draws: 16650 calls, 0 returned a prompt on a disabled set, 0 repeated the previous prompt, 0 threw.
- **`checkAnswer` is consistent with the voicing and the shapes.** For all 623 playable prompts: the `triadVoicing` answer is accepted (12 and 24 frets, any order), the octave copy (+12 frets) is accepted on 24 frets (623 of 623), every `triadShapes` shape of the prompt's inversion on its string set is accepted, and every shape of another inversion or another string set is rejected, on 12 and on 24 frets (0 mismatches).
- **Prompts with more than one valid shape.** On 12 frets 2 of the 623 (621 have exactly one): G major second inversion on strings 4-3-2 (D, G, B) and E minor first inversion on strings 3-2-1 (G, B, E). Both have the all-open shape `0/0/0` and its copy `12/12/12`, and both shapes are accepted. On 24 frets 623 of 623 have two or more (621 have two, the two all-open ones have three).
- **No prompt is unreachable.** Every playable prompt has its `triadVoicing` shape within frets 0 to 12, which the 12-fret board shows (hit targets cover frets 0 to 12), so no prompt needs a click beyond the visible frets.

### Discrepancies between the spec and the code (none changes a rule, a note or a Spanish text)

- **Old tests need the new field.** Spec section 7 says the old tests "keep passing with the default settings". Seven literals in `src/core/practice.test.ts` build a `PracticeSettings` without `stringSets`; they would throw at runtime and fail `tsc`, so Task 1 adds `stringSets: TRIAD_STRING_SETS` to each (the tests keep their meaning).
- **`isPlayable` is not called twice.** Spec section 4 says `generatePrompt` "additionally requires" the set to be enabled. `promptStringSet` is defined exactly when a voicing exists, so the acceptance test uses it alone (`isPlayable` stays exported and unchanged); a test pins the equivalence over all 1080 prompts.
- **`TRIAD_STRING_SETS` moves.** `DEFAULT_SETTINGS` needs it at module load, so the constant moves above the settings (a `const` read before its line throws); its value and doc comment are unchanged.
- **Gaps in the spec, decided here (see Rulings).** The status line after the owner edits the marks or reveals the answer; "Mostrar respuesta" after a correct check; marked notes beyond the visible frets; where the board sits on the screen.

---

## File Structure

| File | Change |
|---|---|
| `src/core/practice.ts` | `stringSets` in `PracticeSettings`/`DEFAULT_SETTINGS`, `TRIAD_STRING_SETS` moved up, `promptStringSet`, the filter in `generatePrompt`, `AnswerCheck`, `checkAnswer` |
| `src/core/practice.test.ts` | seven settings literals get `stringSets`; new `string sets` and `checkAnswer` suites (29 tests) |
| `src/ui/practiceText.ts`, `src/ui/practiceText.test.ts` | instruction and result sentences; one new test |
| `src/ui/PracticePanel.tsx` | "Grupo de cuerdas" group (Task 2); clicking, "Comprobar", scoring and the status line replace "Acerté / Fallé" (Task 3) |
| `src/ui/PracticePanel.test.tsx` | three string-set tests (Task 2); the grading test is replaced by a click-answers suite (Task 3) |
| `src/app/spanish.test.tsx`, `src/app/App.test.tsx` | the Spanish guard walks the new flow; one App test for the fret count |
| `src/app/styles.css` | `.practice-status` |
| `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-practice-clicks-design.md`, `docs/superpowers/plans/2026-10-20-practice-clicks.md` | Task 4 documentation |

---

### Task 1: The core: string sets, `promptStringSet` and `checkAnswer`

**Files:**
- Modify: `src/core/practice.ts`
- Test: `src/core/practice.test.ts`

**Interfaces:**
- Consumes (existing, unchanged): `FretPosition` and `noteAt` (`src/core/fretboard.ts`), `triadVoicing(prompt)`, `triadShapes(rootPitchClass, quality, lowestString, fretCount)`, `VOICING_ORDER` (module-private in `practice.ts`), `TRIAD_STRING_SETS`, `buildPrompt`, `isPlayable`.
- Produces: `PracticeSettings.stringSets: readonly number[]` (values from `TRIAD_STRING_SETS`), `DEFAULT_SETTINGS.stringSets` (all four), `promptStringSet(prompt: PracticePrompt): number | undefined`, `AnswerCheck = { readonly correct: boolean }`, `checkAnswer(prompt: PracticePrompt, clicks: readonly FretPosition[], fretCount: 12 | 24): AnswerCheck`. Tasks 2 and 3 rely on these names.

- [ ] **Step 1: Write the failing tests and give the old tests the new field**

In `src/core/practice.test.ts`, replace:

```ts
  PracticeInversion,
  PracticeQuality,
  TRIAD_STRING_SETS,
  TriadShape,
  answerFor,
  buildPrompt,
  generatePrompt,
  isPlayable,
  rootNameFor,
```

with:

```ts
  PracticeInversion,
  PracticeQuality,
  PracticeSettings,
  TRIAD_STRING_SETS,
  TriadShape,
  answerFor,
  buildPrompt,
  checkAnswer,
  generatePrompt,
  isPlayable,
  promptStringSet,
  rootNameFor,
```

In `src/core/practice.test.ts`, replace:

```ts
    const settings = { qualities: ['aug'], inversions: ['second'] } as const;
```

with:

```ts
    const settings = { qualities: ['aug'], inversions: ['second'], stringSets: TRIAD_STRING_SETS } as const;
```

In `src/core/practice.test.ts`, replace:

```ts
    const settings = { qualities: PRACTICE_QUALITIES, inversions: ['first'] } as const;
```

with:

```ts
    const settings = { qualities: PRACTICE_QUALITIES, inversions: ['first'], stringSets: TRIAD_STRING_SETS } as const;
```

In `src/core/practice.test.ts`, replace:

```ts
    const settings = { qualities: ['maj'], inversions: ['first'] } as const;
```

with:

```ts
    const settings = { qualities: ['maj'], inversions: ['first'], stringSets: TRIAD_STRING_SETS } as const;
```

In `src/core/practice.test.ts`, replace:

```ts
    expect(() => generatePrompt({ qualities: [], inversions: ['root'] }, Math.random)).toThrow();
    expect(() => generatePrompt({ qualities: ['maj'], inversions: [] }, Math.random)).toThrow();
```

with:

```ts
    const stringSets = TRIAD_STRING_SETS;
    expect(() => generatePrompt({ qualities: [], inversions: ['root'], stringSets }, Math.random)).toThrow();
    expect(() => generatePrompt({ qualities: ['maj'], inversions: [], stringSets }, Math.random)).toThrow();
```

In `src/core/practice.test.ts`, replace:

```ts
        const settings = { qualities: [quality], inversions: [inversion] } as const;
```

with:

```ts
        const settings = { qualities: [quality], inversions: [inversion], stringSets: TRIAD_STRING_SETS } as const;
```

Append to the end of `src/core/practice.test.ts`:

```ts
describe('string sets', () => {
  const ROOT_SLOT: Readonly<Record<PracticeInversion, number>> = { root: 0, first: 2, second: 1 };
  const everyPrompt = () => {
    const prompts: ReturnType<typeof buildPrompt>[] = [];
    for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
      for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
        for (const quality of PRACTICE_QUALITIES) {
          for (const inversion of PRACTICE_INVERSIONS) prompts.push(buildPrompt(stringIndex, fret, quality, inversion));
        }
      }
    }
    return prompts;
  };
  /** Every non-empty combination of the four string sets, in TRIAD_STRING_SETS order (15 in all). */
  const combinations = (): number[][] =>
    Array.from({ length: (1 << TRIAD_STRING_SETS.length) - 1 }, (_, index) =>
      TRIAD_STRING_SETS.filter((_set, bit) => (index + 1) & (1 << bit)),
    );
  /** Small deterministic generator (linear congruential), restarted for every call site. */
  const lcg = (seed: number) => {
    let state = seed;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  };

  it('enables the four string sets by default', () => {
    expect(DEFAULT_SETTINGS.stringSets).toEqual([0, 1, 2, 3]);
  });

  it.each([
    [1, 5, 'maj', 'root', 1], // D F# A on strings 5-4-3
    [1, 5, 'maj', 'second', 0], // A D F# on strings 6-5-4: the root sits on the middle string
    [3, 6, 'maj', 'root', 3], // the worked example of the practice spec, on strings 3-2-1
    [4, 3, 'dim', 'first', 2], // F Ab D on strings 4-3-2: the root sits on the highest string
    [0, 5, 'maj', 'first', undefined], // the set would start below string 6
    [0, 0, 'maj', 'root', undefined], // wide voicing, rejected
  ] as const)('promptStringSet(buildPrompt(%i, %i, %s, %s)) is %s', (string, fret, quality, inversion, expected) => {
    expect(promptStringSet(buildPrompt(string, fret, quality, inversion))).toBe(expected);
  });

  it('is the prompt string minus the root slot of its inversion, and undefined without a voicing', () => {
    let withSet = 0;
    for (const prompt of everyPrompt()) {
      const expected = isPlayable(prompt) ? prompt.stringIndex - ROOT_SLOT[prompt.inversion] : undefined;
      expect(promptStringSet(prompt), `${prompt.stringIndex} ${prompt.fret} ${prompt.quality} ${prompt.inversion}`).toBe(expected);
      if (expected !== undefined) withSet++;
    }
    expect(withSet).toBe(623);
  });

  it('has 152, 152, 160 and 159 playable prompts on the four string sets, and at least 8 of 12 for every type and inversion', () => {
    const perSet = [0, 0, 0, 0];
    const perKind = new Map<string, number[]>();
    for (const prompt of everyPrompt()) {
      const set = promptStringSet(prompt);
      if (set === undefined) continue;
      perSet[set] = (perSet[set] as number) + 1;
      const kind = `${prompt.quality} ${prompt.inversion}`;
      const counts = perKind.get(kind) ?? [0, 0, 0, 0];
      counts[set] = (counts[set] as number) + 1;
      perKind.set(kind, counts);
    }
    expect(perSet).toEqual([152, 152, 160, 159]);
    expect(perKind.size).toBe(15);
    for (const [kind, counts] of perKind) {
      for (const count of counts) expect(count, kind).toBeGreaterThanOrEqual(8);
    }
  });

  it('only returns prompts on an enabled string set, for every combination of sets, with fixed and constant random sources', () => {
    for (const stringSets of combinations()) {
      for (const quality of PRACTICE_QUALITIES) {
        for (const inversion of PRACTICE_INVERSIONS) {
          const settings: PracticeSettings = { qualities: [quality], inversions: [inversion], stringSets };
          for (const r of [0, 0.25, 0.5, 0.75, 0.9999999]) {
            const where = `sets ${stringSets.join(',')} ${quality} ${inversion} constant ${r}`;
            const first = generatePrompt(settings, () => r);
            expect(stringSets, where).toContain(promptStringSet(first));
            const second = generatePrompt(settings, () => r, first);
            expect(stringSets, `${where}, second`).toContain(promptStringSet(second));
            expect(second, `${where}, second`).not.toEqual(first);
          }
        }
      }
    }
  });

  it('only returns prompts on an enabled string set when drawing from every type and inversion', () => {
    for (const stringSets of combinations()) {
      const random = lcg(2026);
      let previous = generatePrompt({ ...DEFAULT_SETTINGS, stringSets }, random);
      for (let i = 0; i < 100; i++) {
        const prompt = generatePrompt({ ...DEFAULT_SETTINGS, stringSets }, random, previous);
        expect(stringSets, `sets ${stringSets.join(',')} draw ${i}`).toContain(promptStringSet(prompt));
        expect(prompt).not.toEqual(previous);
        previous = prompt;
      }
    }
  });

  it('reaches every enabled string set when several are enabled', () => {
    const random = lcg(99);
    const seen = new Set<number>();
    let previous = generatePrompt(DEFAULT_SETTINGS, random);
    for (let i = 0; i < 300; i++) {
      previous = generatePrompt(DEFAULT_SETTINGS, random, previous);
      seen.add(promptStringSet(previous) as number);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });

  it('throws when no string set is enabled', () => {
    expect(() => generatePrompt({ ...DEFAULT_SETTINGS, stringSets: [] }, Math.random)).toThrow();
  });
});

describe('checkAnswer', () => {
  const pos = (string: number, fret: number): FretPosition => ({ string, fret });
  // D major, root position, root on the A string (index 1) fret 5: D F# A on strings 5, 4 and 3.
  const prompt = buildPrompt(1, 5, 'maj', 'root');
  const ANSWER = [pos(1, 5), pos(2, 4), pos(3, 2)];
  const OCTAVE = [pos(1, 17), pos(2, 16), pos(3, 14)];

  it('accepts the voicing of the prompt on 12 and on 24 frets', () => {
    expect(triadVoicing(prompt)).toEqual(ANSWER);
    expect(checkAnswer(prompt, ANSWER, 12)).toEqual({ correct: true });
    expect(checkAnswer(prompt, ANSWER, 24)).toEqual({ correct: true });
  });

  it('does not depend on the order of the clicks', () => {
    const [a, b, c] = ANSWER as [FretPosition, FretPosition, FretPosition];
    for (const order of [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]) {
      expect(checkAnswer(prompt, order, 12).correct).toBe(true);
    }
  });

  it('accepts the same shape one octave higher on 24 frets and rejects it on 12', () => {
    expect(checkAnswer(prompt, OCTAVE, 24).correct).toBe(true);
    expect(checkAnswer(prompt, OCTAVE, 12).correct).toBe(false);
  });

  it('rejects a mix of the two zones', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 16), pos(3, 14)], 24).correct).toBe(false);
  });

  it('rejects the right notes with the wrong bass note', () => {
    expect(checkAnswer(prompt, [pos(1, 9), pos(2, 7), pos(3, 7)], 12).correct).toBe(false); // F# A D, the first inversion
    expect(checkAnswer(prompt, [pos(0, 5), pos(1, 5), pos(2, 4)], 12).correct).toBe(false); // A D F#, the second inversion
  });

  it('rejects a valid triad whose root is not on the prompt string', () => {
    // D F# A on strings 6-5-4 (root on the low E string): a valid shape, but not the one asked for.
    expect(checkAnswer(prompt, [pos(0, 10), pos(1, 9), pos(2, 7)], 12).correct).toBe(false);
  });

  it('rejects a wrong note', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(3, 3)], 12).correct).toBe(false); // A# instead of A
  });

  it('rejects a note on the wrong string', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(4, 10)], 12).correct).toBe(false); // the A on the B string
  });

  it('rejects the right note names spread over a span wider than the cap', () => {
    expect(checkAnswer(prompt, [pos(1, 5), pos(2, 4), pos(3, 14)], 24).correct).toBe(false);
  });

  it('rejects fewer or more than three clicks and repeated positions', () => {
    const [root, third] = ANSWER as [FretPosition, FretPosition, FretPosition];
    expect(checkAnswer(prompt, [], 12).correct).toBe(false);
    expect(checkAnswer(prompt, ANSWER.slice(0, 2), 12).correct).toBe(false);
    expect(checkAnswer(prompt, [...ANSWER, pos(4, 2)], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [...ANSWER, root], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [root, root, third], 12).correct).toBe(false);
    expect(checkAnswer(prompt, [root, root, root], 12).correct).toBe(false);
  });

  it('wants an open string clicked at fret 0, and fret 12 only when the shape still fits', () => {
    const open = buildPrompt(0, 3, 'maj', 'root'); // G major: G B D on strings 6-5-4, frets 3 / 2 / 0
    expect(triadVoicing(open)).toEqual([pos(0, 3), pos(1, 2), pos(2, 0)]);
    expect(checkAnswer(open, [pos(0, 3), pos(1, 2), pos(2, 0)], 12).correct).toBe(true);
    expect(checkAnswer(open, [pos(0, 3), pos(1, 2), pos(2, 12)], 12).correct).toBe(false);
  });

  it('accepts both the open and the fret-12 shape when each of them is valid', () => {
    const allOpen = buildPrompt(3, 0, 'maj', 'second'); // D G B on the open D, G and B strings
    expect(checkAnswer(allOpen, [pos(2, 0), pos(3, 0), pos(4, 0)], 12).correct).toBe(true);
    expect(checkAnswer(allOpen, [pos(2, 12), pos(3, 12), pos(4, 12)], 12).correct).toBe(true);
    expect(checkAnswer(allOpen, [pos(2, 0), pos(3, 12), pos(4, 0)], 12).correct).toBe(false);
  });

  it('checks a prompt whose root sits on the highest string of its set', () => {
    const first = buildPrompt(4, 3, 'dim', 'first'); // F Ab D on strings 4-3-2, root D on the B string
    expect(checkAnswer(first, [pos(2, 3), pos(3, 1), pos(4, 3)], 12).correct).toBe(true);
    expect(checkAnswer(first, [pos(2, 15), pos(3, 13), pos(4, 15)], 24).correct).toBe(true);
    expect(checkAnswer(first, [pos(2, 3), pos(3, 1), pos(4, 15)], 24).correct).toBe(false);
  });

  it('never accepts a prompt whose string set does not exist', () => {
    const impossible = buildPrompt(0, 5, 'maj', 'first'); // the set would start below string 6
    expect(checkAnswer(impossible, [pos(0, 5), pos(1, 5), pos(2, 4)], 24).correct).toBe(false);
  });

  describe('consistency sweep over every playable prompt', () => {
    const playable = () => {
      const prompts: ReturnType<typeof buildPrompt>[] = [];
      for (let stringIndex = 0; stringIndex < 6; stringIndex++) {
        for (let fret = 0; fret <= MAX_PRACTICE_FRET; fret++) {
          for (const quality of PRACTICE_QUALITIES) {
            for (const inversion of PRACTICE_INVERSIONS) {
              const candidate = buildPrompt(stringIndex, fret, quality, inversion);
              if (isPlayable(candidate)) prompts.push(candidate);
            }
          }
        }
      }
      return prompts;
    };

    it('accepts the triadVoicing answer of every playable prompt, in any order, on 12 and on 24 frets', () => {
      const prompts = playable();
      expect(prompts).toHaveLength(623);
      for (const candidate of prompts) {
        const voicing = triadVoicing(candidate) as readonly FretPosition[];
        const where = `${candidate.stringIndex} ${candidate.fret} ${candidate.quality} ${candidate.inversion}`;
        expect(checkAnswer(candidate, voicing, 12).correct, where).toBe(true);
        expect(checkAnswer(candidate, [...voicing].reverse(), 24).correct, where).toBe(true);
      }
    });

    it('accepts exactly the shapes of its inversion on its string set, never those of another inversion or string set', () => {
      const tally = { accepted12: 0, accepted24: 0, moreThanOne12: 0, moreThanOne24: 0 };
      for (const candidate of playable()) {
        const set = promptStringSet(candidate) as number;
        const rootPitchClass = noteAt(candidate.stringIndex, candidate.fret).pitchClass;
        for (const fretCount of [12, 24] as const) {
          let own = 0;
          for (const lowestString of TRIAD_STRING_SETS) {
            for (const shape of triadShapes(rootPitchClass, candidate.quality, lowestString, fretCount)) {
              const expected = lowestString === set && shape.inversion === candidate.inversion;
              const where = `${candidate.stringIndex} ${candidate.fret} ${candidate.quality} ${candidate.inversion}, shape ${shape.inversion} ${shape.positions.map((p) => p.fret).join('/')} on set ${lowestString}, ${fretCount} frets`;
              expect(checkAnswer(candidate, shape.positions, fretCount).correct, where).toBe(expected);
              if (expected) own++;
            }
          }
          if (fretCount === 12) {
            tally.accepted12 += own;
            if (own > 1) tally.moreThanOne12++;
          } else {
            tally.accepted24 += own;
            if (own > 1) tally.moreThanOne24++;
          }
        }
      }
      // 621 prompts have one valid shape on 12 frets and two have two (the all-open shape and its fret-12 copy);
      // on 24 frets 621 have two and two have three.
      expect(tally).toEqual({ accepted12: 625, accepted24: 1248, moreThanOne12: 2, moreThanOne24: 623 });
    });
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/core/practice.test.ts`
Expected: FAIL, `139 tests | 29 failed` (the 29 new tests; the old ones still pass): `DEFAULT_SETTINGS.stringSets` is `undefined`, and `promptStringSet` / `checkAnswer` are not functions.

- [ ] **Step 3: Write the minimal implementation**

In `src/core/practice.ts`, replace:

```ts
export const PRACTICE_INVERSIONS: readonly PracticeInversion[] = ['root', 'first', 'second'];

export interface PracticeSettings {
  readonly qualities: readonly PracticeQuality[];
  readonly inversions: readonly PracticeInversion[];
}

export const DEFAULT_SETTINGS: PracticeSettings = {
  qualities: PRACTICE_QUALITIES,
  inversions: PRACTICE_INVERSIONS,
};
```

with:

```ts
export const PRACTICE_INVERSIONS: readonly PracticeInversion[] = ['root', 'first', 'second'];

/** Lowest core string index of each adjacent-string set: 0 = strings 6-5-4, 1 = 5-4-3, 2 = 4-3-2, 3 = 3-2-1. */
export const TRIAD_STRING_SETS: readonly number[] = [0, 1, 2, 3];

export interface PracticeSettings {
  readonly qualities: readonly PracticeQuality[];
  readonly inversions: readonly PracticeInversion[];
  /** Enabled string sets: the lowest core string index of each, values from TRIAD_STRING_SETS. */
  readonly stringSets: readonly number[];
}

export const DEFAULT_SETTINGS: PracticeSettings = {
  qualities: PRACTICE_QUALITIES,
  inversions: PRACTICE_INVERSIONS,
  stringSets: TRIAD_STRING_SETS,
};
```

In `src/core/practice.ts`, replace:

```ts
/** Lowest core string index of each adjacent-string set: 0 = strings 6-5-4, 1 = 5-4-3, 2 = 4-3-2, 3 = 3-2-1. */
export const TRIAD_STRING_SETS: readonly number[] = [0, 1, 2, 3];

export interface TriadShape {
```

with:

```ts
export interface TriadShape {
```

In `src/core/practice.ts`, replace:

```ts
/** A prompt is playable when a closed triad on three adjacent strings matches it (see `triadVoicing`). */
export function isPlayable(prompt: PracticePrompt): boolean {
  return triadVoicing(prompt) !== undefined;
}
```

with:

```ts
/** A prompt is playable when a closed triad on three adjacent strings matches it (see `triadVoicing`). */
export function isPlayable(prompt: PracticePrompt): boolean {
  return triadVoicing(prompt) !== undefined;
}

/** The string set of a prompt: the lowest core string index of its voicing. `undefined` when the prompt has no voicing. */
export function promptStringSet(prompt: PracticePrompt): number | undefined {
  return triadVoicing(prompt)?.[0]?.string;
}
```

In `src/core/practice.ts`, replace:

```ts
/**
 * A random prompt from the enabled pools that has a triad voicing and differs from `previous`. It redraws a
```

with:

```ts
/**
 * A random prompt from the enabled pools that has a triad voicing on an enabled string set and differs from
 * `previous`. It redraws a
```

In `src/core/practice.ts`, replace:

```ts
  if (settings.qualities.length === 0 || settings.inversions.length === 0) {
    throw new Error('Practice settings need at least one chord type and one inversion');
  }
  const acceptable = (prompt: PracticePrompt): boolean =>
    isPlayable(prompt) && !(previous && samePrompt(prompt, previous));
```

with:

```ts
  if (settings.qualities.length === 0 || settings.inversions.length === 0 || settings.stringSets.length === 0) {
    throw new Error('Practice settings need at least one chord type, one inversion and one string set');
  }
  const acceptable = (prompt: PracticePrompt): boolean => {
    const stringSet = promptStringSet(prompt);
    return (
      stringSet !== undefined &&
      settings.stringSets.includes(stringSet) &&
      !(previous && samePrompt(prompt, previous))
    );
  };
```

Append to the end of `src/core/practice.ts`:

```ts
export interface AnswerCheck {
  readonly correct: boolean;
}

const positionKey = ({ string, fret }: FretPosition): string => `${string}:${fret}`;

/**
 * Checks the three positions the owner clicked. The answer is correct when the clicks are exactly the positions of
 * one closed-triad shape (see `triadShapes`) of the prompt's inversion whose root slot lies on the prompt's string.
 * The zone of the neck is free: any such shape within `fretCount` frets counts, for example the octave copy.
 * Click order does not matter; fewer or more than three clicks, or a repeated position, are never correct.
 */
export function checkAnswer(
  prompt: PracticePrompt,
  clicks: readonly FretPosition[],
  fretCount: 12 | 24,
): AnswerCheck {
  const clicked = new Set(clicks.map(positionKey));
  if (clicks.length !== 3 || clicked.size !== 3) return { correct: false };
  const lowestString = prompt.stringIndex - VOICING_ORDER[prompt.inversion].indexOf(0);
  const rootPitchClass = noteAt(prompt.stringIndex, prompt.fret).pitchClass;
  const correct = triadShapes(rootPitchClass, prompt.quality, lowestString, fretCount).some(
    (shape) => shape.inversion === prompt.inversion && shape.positions.every((p) => clicked.has(positionKey(p))),
  );
  return { correct };
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/core/practice.test.ts` (expected: 139 tests pass), then `npm test` (expected: 29 files, 852 tests pass), `npx tsc --noEmit` (no output) and `npm run build` (ok).

- [ ] **Step 5: Commit**

```bash
git add src/core/practice.ts src/core/practice.test.ts
git commit -m "feat: add string sets and answer checking to the practice core"
```

---

### Task 2: The "Grupo de cuerdas" setting

**Files:**
- Modify: `src/ui/PracticePanel.tsx`
- Test: `src/ui/PracticePanel.test.tsx`

**Interfaces:**
- Consumes (Task 1): `PracticeSettings.stringSets`, `TRIAD_STRING_SETS`; existing `stringSetLabel(lowestString: number): string` (`src/ui/practiceText.ts`, returns `Cuerdas 6-5-4` ... `Cuerdas 3-2-1`).
- Produces: a third checkbox group in the panel, labelled `Grupo de cuerdas`, whose options are named by `stringSetLabel`; it follows the same rules as the two existing groups (never empty, applies to the next prompt). Task 3 keeps it unchanged.

- [ ] **Step 1: Write the failing tests**

In `src/ui/PracticePanel.test.tsx`, replace:

```tsx
  });
});

describe('PracticePanel triad marking', () => {
```

with:

```tsx
  });

  it('starts with the four string sets enabled', () => {
    const { getByLabelText } = renderPanel();
    for (const name of ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1']) {
      expect((getByLabelText(name) as HTMLInputElement).checked, name).toBe(true);
    }
  });

  it('never lets the string set group become empty', () => {
    const { getByLabelText } = renderPanel();
    const names = ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2', 'Cuerdas 3-2-1'];
    for (const name of names) fireEvent.click(getByLabelText(name));
    const checked = names.filter((name) => (getByLabelText(name) as HTMLInputElement).checked);
    expect(checked).toEqual(['Cuerdas 3-2-1']);
    fireEvent.click(getByLabelText('Cuerdas 5-4-3'));
    expect((getByLabelText('Cuerdas 5-4-3') as HTMLInputElement).checked).toBe(true);
  });

  it('applies a changed string set to the NEXT prompt and skips prompts on the disabled sets', () => {
    // Prompt 1: D major on strings 5-4-3. Without a restriction, prompt 2 would be D diminished (string 2 (B), strings 4-3-2);
    // with only strings 3-2-1 enabled that draw is rejected and the next one is used: G string, fret 6, root position.
    const values = [0.25, 0.423, 0, 0, 0.75, 0.269, 0.5, 0.4, 0.5, 0.5, 0, 0];
    const { container, getByLabelText, getByRole } = renderPanel(values);
    for (const name of ['Cuerdas 6-5-4', 'Cuerdas 5-4-3', 'Cuerdas 4-3-2']) fireEvent.click(getByLabelText(name));
    expect(text(container, '.practice-title')).toBe('Cuerda 5 (A), nota D');
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(text(container, '.practice-title')).toBe('Cuerda 3 (G), nota Db');
    expect(text(container, '.practice-body')).toBe('Acorde mayor, posición fundamental');
  });
});

describe('PracticePanel triad marking', () => {
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/ui/PracticePanel.test.tsx`
Expected: FAIL, `3 failed | 15 passed (18)`: `Unable to find a label with the text of: Cuerdas 6-5-4`.

- [ ] **Step 3: Write the minimal implementation**

In `src/ui/PracticePanel.tsx`, replace:

```tsx
  PracticeSettings,
  answerFor,
```

with:

```tsx
  PracticeSettings,
  TRIAD_STRING_SETS,
  answerFor,
```

In `src/ui/PracticePanel.tsx`, replace:

```tsx
import { INVERSION_NAMES, QUALITY_NAMES, capitalize, markLegend, promptBody, promptTitle } from './practiceText';
```

with:

```tsx
import {
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  markLegend,
  promptBody,
  promptTitle,
  stringSetLabel,
} from './practiceText';
```

In `src/ui/PracticePanel.tsx`, replace:

```tsx
            {capitalize(INVERSION_NAMES[inversion])}
          </label>
        ))}
      </fieldset>
```

with:

```tsx
            {capitalize(INVERSION_NAMES[inversion])}
          </label>
        ))}
      </fieldset>
      <fieldset className="practice-settings">
        <legend>Grupo de cuerdas</legend>
        {TRIAD_STRING_SETS.map((stringSet) => (
          <label key={stringSet}>
            <input
              type="checkbox"
              checked={settings.stringSets.includes(stringSet)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  stringSets: toggle(TRIAD_STRING_SETS, s.stringSets, stringSet),
                }))
              }
            />
            {stringSetLabel(stringSet)}
          </label>
        ))}
      </fieldset>
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npx vitest run src/ui/PracticePanel.test.tsx` (expected: 18 tests pass), then `npm test` (expected: 29 files, 855 tests pass), `npx tsc --noEmit` (no output) and `npm run build` (ok).

- [ ] **Step 5: Commit**

```bash
git add src/ui/PracticePanel.tsx src/ui/PracticePanel.test.tsx
git commit -m "feat: choose the practice string sets"
```

---

### Task 3: Answer by clicking the fretboard

**Files:**
- Modify: `src/ui/practiceText.ts`, `src/ui/PracticePanel.tsx` (replaced whole), `src/app/styles.css`
- Test: `src/ui/practiceText.test.ts`, `src/ui/PracticePanel.test.tsx`, `src/app/spanish.test.tsx`, `src/app/App.test.tsx`

**Interfaces:**
- Consumes (Tasks 1 and 2): `checkAnswer(prompt, clicks, fretCount)`, `PracticeSettings.stringSets`, the "Grupo de cuerdas" group; existing `Fretboard` props `highlights` and `onPositionClick(string: number, fret: number)` (hit targets `rect.hit` with `role="button"` and the accessible names `Cuerda N (X), traste F` / `Cuerda N (X), al aire`, frets 0 to `fretCount`), `HighlightedPosition` (`{ string; fret; label; role; marked? }`).
- Produces: `CLICK_INSTRUCTION`, `CHECK_CORRECT`, `CHECK_INCORRECT` (`src/ui/practiceText.ts`); the panel buttons `Comprobar`, `Mostrar respuesta`, `Siguiente`; a `<p className="practice-status" role="status">` line. Task 4 documents them.

- [ ] **Step 1: Write the failing tests**

In `src/ui/practiceText.test.ts`, replace:

```ts
import {
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  emptyShapeText,
```

with:

```ts
import {
  CHECK_CORRECT,
  CHECK_INCORRECT,
  CLICK_INSTRUCTION,
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  emptyShapeText,
```

Append to the end of `src/ui/practiceText.test.ts`:

```ts
describe('check wording', () => {
  it('words the instruction and the two results of a check', () => {
    expect(CLICK_INSTRUCTION).toBe('Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».');
    expect(CHECK_CORRECT).toBe('Correcto.');
    expect(CHECK_INCORRECT).toBe(
      'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».',
    );
  });
});
```

In `src/ui/PracticePanel.test.tsx`, replace:

```tsx
const renderPanel = (
```

with:

```tsx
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

const renderPanel = (
```

In `src/ui/PracticePanel.test.tsx`, replace:

```tsx
  it('grades only after revealing, only once per prompt, and counts the session', () => {
    const { container, getByRole } = renderPanel();
    const acerte = getByRole('button', { name: 'Acerté' }) as HTMLButtonElement;
    const falle = getByRole('button', { name: 'Fallé' }) as HTMLButtonElement;
    expect(acerte.disabled).toBe(true);
    expect(falle.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    expect(acerte.disabled).toBe(false);
    fireEvent.click(acerte);
    expect(text(container, '.practice-score')).toBe('Aciertos: 1 de 1');
    expect(acerte.disabled).toBe(true);
    expect(falle.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    expect(acerte.disabled).toBe(true);
    fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
    fireEvent.click(falle);
    expect(text(container, '.practice-score')).toBe('Aciertos: 1 de 2');
  });

  it('moves to the next prompt, hides the answer again and describes the inversion bass', () => {
```

with:

```tsx
  it('moves to the next prompt, hides the answer again and describes the inversion bass', () => {
```

In `src/ui/PracticePanel.test.tsx`, replace:

```tsx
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
```

with:

```tsx
      .sort(byPosition);

  it('marks nothing before the answer is revealed', () => {
```

Append to the end of `src/ui/PracticePanel.test.tsx`:

```tsx
describe('PracticePanel click answers', () => {
  type Panel = ReturnType<typeof renderPanel>;
  const OPEN_NOTES = ['E', 'A', 'D', 'G', 'B', 'E'];
  /** The accessible name of a fretboard hit target, from core positions. */
  const hitName = ({ string, fret }: { string: number; fret: number }) =>
    `Cuerda ${6 - string} (${OPEN_NOTES[string]}), ${fret === 0 ? 'al aire' : `traste ${fret}`}`;
  const click = (panel: Panel, positions: readonly { string: number; fret: number }[]) => {
    for (const position of positions) fireEvent.click(panel.getByLabelText(hitName(position)));
  };
  const press = (panel: Panel, name: string) => fireEvent.click(panel.getByRole('button', { name }));
  const isDisabled = (panel: Panel, name: string) =>
    (panel.getByRole('button', { name }) as HTMLButtonElement).disabled;
  const status = (panel: Panel) => text(panel.container, '[role="status"]');
  const score = (panel: Panel) => text(panel.container, '.practice-score');
  const dots = (panel: Panel) => panel.container.querySelectorAll('.note-dot');
  const hits = (panel: Panel) => panel.container.querySelectorAll('.fretboard .hit');

  const INSTRUCTION = 'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».';
  const INCORRECT = 'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».';
  // First prompt, D major root position: D (string 5, fret 5), F# (string 4, fret 4), A (string 3, fret 2).
  const WRONG_TRIAD = [
    { string: 1, fret: 5 },
    { string: 2, fret: 4 },
    { string: 3, fret: 3 }, // A# instead of A
  ];

  it('asks for the three notes before the first click and offers every position of the board', () => {
    const panel = renderPanel();
    expect(status(panel)).toBe(INSTRUCTION);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    expect(dots(panel)).toHaveLength(0);
    expect(hits(panel)).toHaveLength(6 * 13); // six strings, the open position and 12 frets
    expect(panel.queryByRole('button', { name: 'Acerté' })).toBeNull();
    expect(panel.queryByRole('button', { name: 'Fallé' })).toBeNull();
  });

  it('marks a clicked note with a plain dot and unmarks it with a second click', () => {
    const panel = renderPanel();
    click(panel, [{ string: 1, fret: 5 }]);
    expect(dots(panel)).toHaveLength(1);
    expect(panel.container.querySelector('.note-dot')?.getAttribute('class')).toBe('note-dot other');
    expect(text(panel.container, '.note-dot text')).toBe('');
    click(panel, [{ string: 1, fret: 5 }]);
    expect(dots(panel)).toHaveLength(0);
  });

  it('draws the marked notes without a label whatever the label mode', () => {
    for (const mode of ['names', 'degrees', 'intervals'] as const) {
      const panel = renderPanel(TWO_PROMPTS, mode);
      click(panel, FIRST_TRIAD);
      expect(dotLabels(panel.container), mode).toEqual(new Set(['']));
      expect(dots(panel), mode).toHaveLength(3);
      cleanup();
    }
  });

  it('ignores a fourth click and enables "Comprobar" only with exactly three notes', () => {
    const panel = renderPanel();
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    click(panel, FIRST_TRIAD.slice(0, 2));
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    click(panel, FIRST_TRIAD.slice(2));
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, [{ string: 4, fret: 7 }]);
    expect(dots(panel)).toHaveLength(3);
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, FIRST_TRIAD.slice(0, 1));
    expect(dots(panel)).toHaveLength(2);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
  });

  it('says "Correcto." for the right notes in any order, then locks clicking and checking until "Siguiente"', () => {
    const panel = renderPanel();
    click(panel, [...FIRST_TRIAD].reverse());
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 1 de 1');
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
    expect(hits(panel)).toHaveLength(0);
    expect(dots(panel)).toHaveLength(3);
    expect(panel.container.querySelector('.practice-answer')).toBeNull();
    press(panel, 'Siguiente');
    expect(status(panel)).toBe(INSTRUCTION);
    expect(dots(panel)).toHaveLength(0);
    expect(hits(panel)).toHaveLength(6 * 13);
    expect(isDisabled(panel, 'Comprobar')).toBe(true);
  });

  it('says "Incorrecto" for wrong notes, lets the owner correct them, and counts only the first check', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    expect(status(panel)).toBe(INCORRECT);
    expect(score(panel)).toBe('Aciertos: 0 de 1');
    expect(hits(panel)).toHaveLength(6 * 13);
    expect(isDisabled(panel, 'Comprobar')).toBe(false);
    click(panel, [{ string: 3, fret: 3 }]); // unmark the wrong note: the old result no longer applies
    expect(status(panel)).toBe(INSTRUCTION);
    click(panel, [{ string: 3, fret: 2 }]);
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 0 de 1');
  });

  it('does not change the result when a fourth click is ignored', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    click(panel, [{ string: 4, fret: 7 }]);
    expect(status(panel)).toBe(INCORRECT);
  });

  it('counts a repeated wrong check once, and the next prompt separately', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Comprobar');
    expect(score(panel)).toBe('Aciertos: 0 de 1');
    press(panel, 'Siguiente');
    expect(text(panel.container, '.practice-title')).toBe('Cuerda 2 (B), nota D');
    click(panel, SECOND_TRIAD);
    press(panel, 'Comprobar');
    expect(score(panel)).toBe('Aciertos: 1 de 2');
  });

  it('counts "Mostrar respuesta" before any check as a miss, and nothing more after a check', () => {
    const revealFirst = renderPanel();
    press(revealFirst, 'Mostrar respuesta');
    expect(score(revealFirst)).toBe('Aciertos: 0 de 1');
    expect(isDisabled(revealFirst, 'Comprobar')).toBe(true);
    expect(hits(revealFirst)).toHaveLength(0);
    press(revealFirst, 'Siguiente');
    click(revealFirst, SECOND_TRIAD);
    press(revealFirst, 'Comprobar');
    expect(score(revealFirst)).toBe('Aciertos: 1 de 2');
    press(revealFirst, 'Mostrar respuesta');
    expect(score(revealFirst)).toBe('Aciertos: 1 de 2');
    cleanup();

    const checkFirst = renderPanel();
    click(checkFirst, WRONG_TRIAD);
    press(checkFirst, 'Comprobar');
    press(checkFirst, 'Mostrar respuesta');
    expect(score(checkFirst)).toBe('Aciertos: 0 de 1');
  });

  it('clears the marked notes on "Mostrar respuesta" and draws the answer in their place', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD.slice(0, 2));
    press(panel, 'Mostrar respuesta');
    expect(dotLabels(panel.container)).toEqual(new Set(['D', 'F#', 'A']));
    expect(panel.container.querySelectorAll('.note-ring')).toHaveLength(3);
    expect(status(panel)).toBe('');
    expect(text(panel.container, '.answer-name')).toBe('D');
    press(panel, 'Siguiente');
    expect(dots(panel)).toHaveLength(0);
    expect(status(panel)).toBe(INSTRUCTION);
  });

  it('keeps "Correcto." and the score when the answer is revealed after a hit', () => {
    const panel = renderPanel();
    click(panel, FIRST_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Mostrar respuesta');
    expect(status(panel)).toBe('Correcto.');
    expect(score(panel)).toBe('Aciertos: 1 de 1');
    expect(panel.container.querySelectorAll('.note-ring')).toHaveLength(3);
  });

  it('clears the notes and the result on "Siguiente" after a miss', () => {
    const panel = renderPanel();
    click(panel, WRONG_TRIAD);
    press(panel, 'Comprobar');
    press(panel, 'Siguiente');
    expect(status(panel)).toBe(INSTRUCTION);
    expect(dots(panel)).toHaveLength(0);
  });

  it('accepts an open string clicked in the open column', () => {
    // String 6 (E), fret 3 = G, major, root position: G B D with the D string open.
    const panel = renderPanel([0, 0.25, 0, 0]);
    expect(text(panel.container, '.practice-title')).toBe('Cuerda 6 (E), nota G');
    click(panel, [
      { string: 0, fret: 3 },
      { string: 1, fret: 2 },
      { string: 2, fret: 0 },
    ]);
    const open = [...panel.container.querySelectorAll('.note-dot circle')].map((circle) =>
      Number(circle.getAttribute('cx')),
    );
    expect(open).toContain(noteCenterX(0, 12, 1000));
    press(panel, 'Comprobar');
    expect(status(panel)).toBe('Correcto.');
  });

  it('checks against the fret count of the board: the octave copy is right on 24 frets only', () => {
    const OCTAVE = [
      { string: 1, fret: 17 },
      { string: 2, fret: 16 },
      { string: 3, fret: 14 },
    ];
    const wide = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
    click(wide, OCTAVE);
    press(wide, 'Comprobar');
    expect(status(wide)).toBe('Correcto.');
    cleanup();
    const narrow = renderPanel();
    expect(narrow.queryByLabelText(hitName(OCTAVE[0] as { string: number; fret: number }))).toBeNull();
  });

  it('hides the notes beyond the visible frets when the board shrinks and drops them on the next click', () => {
    const wide = render(<PracticePanel labelMode="names" fretCount={24} random={sequence(TWO_PROMPTS)} />);
    click(wide, [
      { string: 1, fret: 5 },
      { string: 2, fret: 16 },
      { string: 3, fret: 14 },
    ]);
    expect(isDisabled(wide, 'Comprobar')).toBe(false);
    wide.rerender(<PracticePanel labelMode="names" fretCount={12} random={sequence(TWO_PROMPTS)} />);
    expect(dots(wide)).toHaveLength(1);
    expect(isDisabled(wide, 'Comprobar')).toBe(true);
    click(wide, [{ string: 2, fret: 4 }]);
    click(wide, [{ string: 3, fret: 2 }]);
    press(wide, 'Comprobar');
    expect(status(wide)).toBe('Correcto.');
  });
});
```

In `src/app/spanish.test.tsx`, replace:

```tsx
  it('has no English words across many prompts, hidden and revealed', () => {
    const { container, getByRole } = render(
      <PracticePanel labelMode="names" fretCount={12} random={seeded(7)} />,
    );
    for (let i = 0; i < 60; i++) {
      expectNoEnglish(container, `prompt ${i} (hidden)`);
      fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
      expectNoEnglish(container, `prompt ${i} (revealed)`);
      fireEvent.click(getByRole('button', { name: 'Acerté' }));
      fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    }
  });
```

with:

```tsx
  it('has no English words across many prompts, hidden, checked and revealed', () => {
    const { container, getByRole } = render(
      <PracticePanel labelMode="names" fretCount={12} random={seeded(7)} />,
    );
    for (let i = 0; i < 40; i++) {
      expectNoEnglish(container, `prompt ${i} (hidden)`);
      // The open positions of strings 6, 5 and 4: three marked notes that are almost never the answer.
      const hits = container.querySelectorAll('.fretboard .hit');
      for (const index of [0, 13, 26]) fireEvent.click(hits[index] as Element);
      fireEvent.click(getByRole('button', { name: 'Comprobar' }));
      expectNoEnglish(container, `prompt ${i} (checked)`);
      fireEvent.click(getByRole('button', { name: 'Mostrar respuesta' }));
      expectNoEnglish(container, `prompt ${i} (revealed)`);
      fireEvent.click(getByRole('button', { name: 'Siguiente' }));
    }
  }, 30000);

  it('has no English words in the result of a right check', () => {
    // A constant 0.25 draws string 5 (A), fret 3 = C, minor, root position: C Eb G on frets 3 / 1 / open.
    const { container, getByRole, getByLabelText } = render(
      <PracticePanel labelMode="names" fretCount={12} random={() => 0.25} />,
    );
    expect(container.querySelector('.practice-title')?.textContent).toBe('Cuerda 5 (A), nota C');
    for (const name of ['Cuerda 5 (A), traste 3', 'Cuerda 4 (D), traste 1', 'Cuerda 3 (G), al aire']) {
      fireEvent.click(getByLabelText(name));
    }
    fireEvent.click(getByRole('button', { name: 'Comprobar' }));
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Correcto.');
    expectNoEnglish(container, 'practice tab (right check)');
  });
```

In `src/app/spanish.test.tsx`, replace:

```tsx
  'Práctica', 'Mostrar respuesta', 'Acerté', 'Fallé', 'Siguiente', 'Tipos de acorde',
```

with:

```tsx
  'Práctica', 'Mostrar respuesta', 'Comprobar', 'Correcto.', 'Siguiente', 'Tipos de acorde',
  'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».',
  'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».',
```

In `src/app/spanish.test.tsx`, replace:

```tsx
  'Triad explorer', 'Chord type', 'String set', 'Strings 6-5-4',
```

with:

```tsx
  'Mark the three notes of the triad and press Check.',
  'Incorrect. Fix the notes and check again, or press Show answer.',
  'Triad explorer', 'Chord type', 'String set', 'Strings 6-5-4',
```

In `src/app/App.test.tsx`, replace:

```tsx
      expect(labels).toEqual(new Set(['D', 'F#', 'A']));
    } finally {
      spy.mockRestore();
    }
  });
});

describe('App triad explorer', () => {
```

with:

```tsx
      expect(labels).toEqual(new Set(['D', 'F#', 'A']));
    } finally {
      spy.mockRestore();
    }
  });

  it('checks a clicked answer in the practice tab against the fret count chosen in the app', () => {
    const values = [0.25, 0.423, 0, 0]; // string 5 (A), fret 5 = D, major, root position
    let i = 0;
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => values[i++ % values.length] as number);
    try {
      const { container, getByRole, getByLabelText } = render(<App />);
      fireEvent.click(getByRole('tab', { name: 'Práctica' }));
      fireEvent.change(getByLabelText('Trastes'), { target: { value: '24' } });
      // The same triad one octave higher: only a 24-fret board has it.
      for (const name of ['Cuerda 5 (A), traste 17', 'Cuerda 4 (D), traste 16', 'Cuerda 3 (G), traste 14']) {
        fireEvent.click(getByLabelText(name));
      }
      fireEvent.click(getByRole('button', { name: 'Comprobar' }));
      expect(container.querySelector('.practice-status')?.textContent).toBe('Correcto.');
      expect(container.querySelector('.practice-score')?.textContent).toBe('Aciertos: 1 de 1');
    } finally {
      spy.mockRestore();
    }
  });
});

describe('App triad explorer', () => {
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm test`
Expected: FAIL, `19 failed | 857 passed (876)` in 4 files: `practiceText.test.ts` (1: the three constants are `undefined`), `PracticePanel.test.tsx` (15: the whole click-answers suite, `Unable to find a label with the text of: Cuerda 5 (A), traste 5`), `spanish.test.tsx` (2) and `App.test.tsx` (1: `Unable to find an accessible element with the role "button" and name "Comprobar"`).

- [ ] **Step 3: Write the minimal implementation**

Append to the end of `src/ui/practiceText.ts`:

```ts
/** Status line before the first check of a prompt. */
export const CLICK_INSTRUCTION = 'Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».';

/** Status line after a check. */
export const CHECK_CORRECT = 'Correcto.';
export const CHECK_INCORRECT = 'Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta».';
```

Replace the whole content of `src/ui/PracticePanel.tsx` with:

```tsx
import { useMemo, useState } from 'react';
import { FretPosition } from '../core/fretboard';
import {
  DEFAULT_SETTINGS,
  PRACTICE_INVERSIONS,
  PRACTICE_QUALITIES,
  PracticePrompt,
  PracticeSettings,
  TRIAD_STRING_SETS,
  answerFor,
  checkAnswer,
  generatePrompt,
  triadVoicing,
} from '../core/practice';
import { STANDARD_GUITAR } from '../core/tuning';
import { Fretboard } from './Fretboard';
import { DisplayMode, HighlightedPosition, computeChordHighlights } from './highlights';
import {
  CHECK_CORRECT,
  CHECK_INCORRECT,
  CLICK_INSTRUCTION,
  INVERSION_NAMES,
  QUALITY_NAMES,
  capitalize,
  markLegend,
  promptBody,
  promptTitle,
  stringSetLabel,
} from './practiceText';
import { ToneList } from './ToneList';

const STRING_COUNT = STANDARD_GUITAR.strings.length;
/** A triad has three notes: the owner marks at most this many. */
const MARK_COUNT = 3;

type Outcome = 'pending' | 'correct' | 'incorrect';

export interface PracticePanelProps {
  labelMode: DisplayMode;
  fretCount: 12 | 24;
  /** Random source in [0, 1); injectable so tests can fix the prompts. */
  random?: () => number;
}

/** Adds or removes `item` keeping the canonical order; never leaves the list empty. */
function toggle<T>(all: readonly T[], current: readonly T[], item: T): readonly T[] {
  const next = current.includes(item)
    ? current.filter((x) => x !== item)
    : all.filter((x) => x === item || current.includes(x));
  return next.length === 0 ? current : next;
}

const samePosition = (a: FretPosition, b: FretPosition): boolean => a.string === b.string && a.fret === b.fret;

export function PracticePanel({ labelMode, fretCount, random = Math.random }: PracticePanelProps) {
  const [settings, setSettings] = useState<PracticeSettings>(DEFAULT_SETTINGS);
  const [prompt, setPrompt] = useState<PracticePrompt>(() => generatePrompt(DEFAULT_SETTINGS, random));
  const [revealed, setRevealed] = useState(false);
  const [marked, setMarked] = useState<readonly FretPosition[]>([]);
  const [outcome, setOutcome] = useState<Outcome>('pending');
  /** The first check (or the reveal) of a prompt counts in the score; later ones do not. */
  const [counted, setCounted] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const answer = useMemo(() => answerFor(prompt), [prompt]);
  const voicing = useMemo(() => triadVoicing(prompt), [prompt]);
  // Notes beyond the visible frets (the board shrank from 24 to 12) are neither drawn nor checked.
  const marks = useMemo(() => marked.filter((position) => position.fret <= fretCount), [marked, fretCount]);
  const locked = revealed || outcome === 'correct';

  const highlights = useMemo((): HighlightedPosition[] => {
    if (!revealed) {
      return marks.map(({ string, fret }) => ({ string, fret, label: '', role: 'other' }));
    }
    const triad = voicing ?? [];
    return computeChordHighlights(answer.chord.tones, labelMode, fretCount).map((highlight) =>
      triad.some((p) => p.string === highlight.string && p.fret === highlight.fret)
        ? { ...highlight, marked: true }
        : highlight,
    );
  }, [revealed, marks, answer, voicing, labelMode, fretCount]);

  const statusText =
    outcome === 'correct'
      ? CHECK_CORRECT
      : revealed
        ? ''
        : outcome === 'incorrect'
          ? CHECK_INCORRECT
          : CLICK_INSTRUCTION;

  const count = (correct: boolean) => {
    if (counted) return;
    setScore((s) => ({ correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
    setCounted(true);
  };

  const toggleMark = (string: number, fret: number) => {
    const position = { string, fret };
    const isMarked = marks.some((mark) => samePosition(mark, position));
    if (!isMarked && marks.length >= MARK_COUNT) return;
    setMarked(isMarked ? marks.filter((mark) => !samePosition(mark, position)) : [...marks, position]);
    setOutcome('pending');
  };

  const check = () => {
    if (locked || marks.length !== MARK_COUNT) return;
    const { correct } = checkAnswer(prompt, marks, fretCount);
    count(correct);
    setOutcome(correct ? 'correct' : 'incorrect');
  };

  const reveal = () => {
    count(false);
    setRevealed(true);
    setMarked([]);
  };

  const next = () => {
    setPrompt((current) => generatePrompt(settings, random, current));
    setRevealed(false);
    setMarked([]);
    setOutcome('pending');
    setCounted(false);
  };

  return (
    <section className="practice" aria-label="Ejercicio de práctica">
      <div className="practice-prompt">
        <p className="practice-title">{promptTitle(prompt)}</p>
        <p className="practice-body">{promptBody(prompt, answer.bass)}</p>
      </div>

      <div className="practice-actions">
        <button type="button" onClick={check} disabled={locked || marks.length !== MARK_COUNT}>
          Comprobar
        </button>
        <button type="button" onClick={reveal} disabled={revealed}>
          Mostrar respuesta
        </button>
        <button type="button" onClick={next}>
          Siguiente
        </button>
      </div>
      <p className="practice-score">
        Aciertos: {score.correct} de {score.total}
      </p>
      <p className="practice-status" role="status">
        {statusText}
      </p>

      <Fretboard fretCount={fretCount} highlights={highlights} onPositionClick={locked ? undefined : toggleMark} />

      {revealed && (
        <section className="practice-answer" aria-label="Respuesta">
          <h3>Respuesta</h3>
          <p className="answer-name">{answer.chord.name}</p>
          <p className="answer-bass">Nota en el bajo: {answer.bass.note}</p>
          <ToneList name={answer.chord.name} tones={answer.chord.tones} />
          {voicing && (
            <p className="answer-mark">{markLegend(voicing.map((p) => STRING_COUNT - p.string))}</p>
          )}
        </section>
      )}

      <fieldset className="practice-settings">
        <legend>Tipos de acorde</legend>
        {PRACTICE_QUALITIES.map((quality) => (
          <label key={quality}>
            <input
              type="checkbox"
              checked={settings.qualities.includes(quality)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  qualities: toggle(PRACTICE_QUALITIES, s.qualities, quality),
                }))
              }
            />
            {capitalize(QUALITY_NAMES[quality])}
          </label>
        ))}
      </fieldset>
      <fieldset className="practice-settings">
        <legend>Inversiones</legend>
        {PRACTICE_INVERSIONS.map((inversion) => (
          <label key={inversion}>
            <input
              type="checkbox"
              checked={settings.inversions.includes(inversion)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  inversions: toggle(PRACTICE_INVERSIONS, s.inversions, inversion),
                }))
              }
            />
            {capitalize(INVERSION_NAMES[inversion])}
          </label>
        ))}
      </fieldset>
      <fieldset className="practice-settings">
        <legend>Grupo de cuerdas</legend>
        {TRIAD_STRING_SETS.map((stringSet) => (
          <label key={stringSet}>
            <input
              type="checkbox"
              checked={settings.stringSets.includes(stringSet)}
              onChange={() =>
                setSettings((s) => ({
                  ...s,
                  stringSets: toggle(TRIAD_STRING_SETS, s.stringSets, stringSet),
                }))
              }
            />
            {stringSetLabel(stringSet)}
          </label>
        ))}
      </fieldset>
    </section>
  );
}
```

In `src/app/styles.css`, replace:

```css
.practice-score { margin: 0; color: var(--muted); }
```

with:

```css
.practice-score { margin: 0; color: var(--muted); }
.practice-status { margin: 0; min-height: 1.5em; }
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm test` (expected: 29 files, 876 tests pass; the Spanish guard walks 40 prompts and takes about 3 seconds), `npx tsc --noEmit` (no output) and `npm run build` (ok).

- [ ] **Step 5: Commit**

```bash
git add src/ui/practiceText.ts src/ui/practiceText.test.ts src/ui/PracticePanel.tsx src/ui/PracticePanel.test.tsx src/app/spanish.test.tsx src/app/App.test.tsx src/app/styles.css
git commit -m "feat: answer practice prompts by clicking the fretboard"
```

---

### Task 4: Documentation

**Files:**
- Modify: `docs/superpowers/STATUS.md`, `docs/superpowers/specs/2026-10-20-practice-clicks-design.md`, `docs/superpowers/plans/2026-10-20-practice-clicks.md`

**Interfaces:**
- Consumes: the results of Tasks 1 to 3 (final totals 29 files / 876 tests).
- Produces: the repository state a fresh session needs (STATUS.md), the spec's section 9, and this plan's Progress log.

- [ ] **Step 1: Update `docs/superpowers/STATUS.md`**

Make these edits with the Edit tool (the file mixes line endings; do not rewrite it whole).

In `docs/superpowers/STATUS.md`, replace:

```md
updated 2026-10-20 on branch `feat/chord-builder` (the top of the branch stack, so it contains everything built).
```

with:

```md
updated 2026-10-20 on branch `feat/practice-clicks` (the top of the branch stack, so it contains everything built).
```

In `docs/superpowers/STATUS.md`, replace:

```md
Current state on `feat/chord-builder`: 29 test files, 822 tests pass (`feat/aug-dim-ideas` had 746,
```

with:

```md
Current state on `feat/practice-clicks`: 29 test files, 876 tests pass (`feat/chord-builder` had 823, `feat/aug-dim-ideas` had 746,
```

In `docs/superpowers/STATUS.md`, replace:

```md
| 10 | `feat/chord-builder` | (this branch) |
```

with:

```md
| 10 | `feat/chord-builder` | `0dc4e54` |
```

In `docs/superpowers/STATUS.md`, replace:

```md
and every position on the fretboard | 29 / 822 |
```

with:

```md
and every position on the fretboard | 29 / 823 |
| 11 | `feat/practice-clicks` | (this branch) | Práctica: a "Grupo de cuerdas" setting limits the prompts to the string sets 6-5-4, 5-4-3, 4-3-2 and 3-2-1 (several can be on); the owner answers by clicking the three notes of the triad on the fretboard and pressing "Comprobar" (the self-graded "Acerté / Fallé" buttons are gone); the first check of a prompt counts in "Aciertos" | 29 / 876 |
```

In `docs/superpowers/STATUS.md`, replace:

```md
Suggested: merge in stack order (1 -> 10) into `main`
```

with:

```md
Suggested: merge in stack order (1 -> 11) into `main`
```

In `docs/superpowers/STATUS.md`, replace:

```md
with a pink ring on the three notes of the closed triad (adjacent strings) that matches the prompt and a legend naming its strings; "Acerté/Fallé" counter; settings as checkboxes (never empty, apply to the next prompt).
```

with:

```md
with a pink ring on the three notes of the closed triad (adjacent strings) that matches the prompt and a legend naming its strings. The owner answers by clicking the three notes on the fretboard (a click marks a plain dot without a label, a second click unmarks it, a fourth is ignored) and pressing "Comprobar": the notes and their order must equal one valid triad shape of the prompt's inversion with its root on the prompt's string, in any zone of the visible frets (on 24 frets the octave copy counts too). A status line says "Correcto." or "Incorrecto. ..."; the first check of a prompt counts in "Aciertos: X de Y" (a retry adds nothing; "Mostrar respuesta" before any check counts as a miss); after a correct check clicking and "Comprobar" stay disabled until "Siguiente". Settings are checkboxes (never empty, apply to the next prompt): chord types, inversions and "Grupo de cuerdas" (the four string sets). Práctica stays triads-only: sevenths and extensions will not be added there (owner decision, 2026-10-20).
```

In `docs/superpowers/STATUS.md`, replace:

```md
(C#m, G#m, Gbaug); self-graded.
```

with:

```md
(C#m, G#m, Gbaug); answered by clicking the fretboard and checked by the app (section 4).
```

In `docs/superpowers/STATUS.md`, replace:

```md
implemented on `feat/chord-builder`; section 9 holds the findings made while planning).
```

with:

```md
implemented on `feat/chord-builder`; section 9 holds the findings made while planning), `practice-clicks-design` (approved 2026-10-20, implemented on `feat/practice-clicks`; section 9 holds the findings made while planning).
```

In `docs/superpowers/STATUS.md`, replace:

```md
`aug-dim-ideas`, `chord-builder`. Each ends
```

with:

```md
`aug-dim-ideas`, `chord-builder`, `practice-clicks`. Each ends
```

In `docs/superpowers/STATUS.md`, replace:

```md
5. Decide how to integrate the ten branches into `main` (merge in order, or PRs).
```

with:

```md
5. Decide how to integrate the eleven branches into `main` (merge in order, or PRs).
```

In `docs/superpowers/STATUS.md`, replace:

```md
then answer questions 28-33 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
```

with:

```md
then answer questions 28-33 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
10. Run `npm run dev`, open "Práctica" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-practice-clicks.md` (string sets, clicking, "Comprobar", scoring, Spanish copy), then answer questions 34-37 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
```

In `docs/superpowers/STATUS.md`, replace:

```md
4. Practice extensions: sevenths and extensions, "mark your fingering and the app verifies", limit prompts to a string set, saved progress.
```

with:

```md
4. Practice: saved progress. Done on `feat/practice-clicks`: limit the prompts to a string set, and answer by clicking the fretboard ("mark your fingering and the app verifies"); only the owner's check is pending (A.10). Dropped by the owner on 2026-10-20: sevenths and extensions in Práctica (the tab stays triads-only).
```

In `docs/superpowers/STATUS.md`, replace:

```md
Keep them in the app state instead, as asked for the triad explorer in question 25?
```

with:

```md
Keep them in the app state instead, as asked for the triad explorer in question 25?
34. Practice clicks, hint: the status line does not say which note was wrong. Would you like a hint after a miss (for example "la nota del bajo no es la correcta")?
35. Practice clicks, scoring: "Mostrar respuesta" before any check counts as a miss. Do you prefer that it does not count?
36. Practice clicks, marked notes: they never show a name. Should they show their names after a correct check?
37. Practice clicks, layout: the fretboard now sits right under the buttons and the status line, and the answer details and the three settings groups moved below it, so clicking needs no scrolling. Keep it, or put the settings back above the board?
```

In `docs/superpowers/STATUS.md`, replace:

```md
1. `git switch feat/chord-builder` and `git pull`; run `npm test` to confirm the baseline (29 files / 822 tests).
```

with:

```md
1. `git switch feat/practice-clicks` and `git pull`; run `npm test` to confirm the baseline (29 files / 876 tests).
```

In `docs/superpowers/STATUS.md`, replace:

```md
con la pendiente B.4 (extensiones de la práctica)
```

with:

```md
con la pendiente B.4 (progreso guardado de la práctica)
```

- [ ] **Step 2: Update the spec**

In `docs/superpowers/specs/2026-10-20-practice-clicks-design.md`, replace:

```md
Amends `2026-10-19-practice-design.md` and `2026-10-19-practice-triad-marking-design.md`. Reuses `triadShapes` from `2026-10-20-triad-explorer-design.md`.
```

with:

```md
Amends `2026-10-19-practice-design.md` and `2026-10-19-practice-triad-marking-design.md`. Reuses `triadShapes` from `2026-10-20-triad-explorer-design.md`.
Status: Approved by the owner on 2026-10-20. Implemented on `feat/practice-clicks` by `docs/superpowers/plans/2026-10-20-practice-clicks.md`; section 9 records what planning found. Sections 1 to 8 were not changed.
```

Append to the end of `docs/superpowers/specs/2026-10-20-practice-clicks-design.md`:

```md

## 9. Findings while planning (2026-10-20)

Found while writing `docs/superpowers/plans/2026-10-20-practice-clicks.md` and checked by running the real `generatePrompt`, `triadVoicing`, `triadShapes` and `checkAnswer` code over all 1080 candidate prompts. No rule or Spanish text of sections 1 to 8 changes.

- **Confirmed.** 623 prompts are playable: 152, 152, 160 and 159 on the four string sets. Every quality x inversion x string set keeps 8 to 12 of its 12 prompts, so the scan of `generatePrompt` terminates for all 15 combinations of sets (16650 calls: none on a disabled set, none repeating the previous prompt). `checkAnswer` accepts the `triadVoicing` answer and its octave copy on 24 frets for all 623, accepts exactly the `triadShapes` shapes of the prompt's inversion on its string set, and rejects every other shape.
- **More than one valid shape.** On 12 frets only 2 of 623 prompts have two valid shapes (G major second inversion and E minor first inversion on their all-open sets: `0/0/0` and `12/12/12`; both are accepted); on 24 frets every prompt has two or three. No prompt needs a click beyond the visible frets; open strings are clicked in the open column (hit target for fret 0) and fret 12 is a hit target on the 12-fret board.
- **`promptStringSet` replaces `isPlayable` in the acceptance test.** It is defined exactly when a voicing exists, so `isPlayable` is not called twice (spec section 4 says "additionally requires"; the behaviour is the same). `TRIAD_STRING_SETS` moved above `DEFAULT_SETTINGS` because the default settings read it at module load.
- **Gaps in the spec, decided in the plan.** An edit of the marked notes clears an old "Incorrecto" (the instruction returns); "Mostrar respuesta" empties the status line, except after a correct check, where "Correcto." stays; "Mostrar respuesta" stays available after a correct check; marked notes beyond the visible frets (the board shrank from 24 to 12) are hidden and ignored by the check; the fretboard sits under the status line, above the answer details and the settings.
- **Narrow settings.** With one type, one inversion and one string set the random drawing misses often (in the narrowest case, 8 acceptable positions of 72, about 8% of the prompts reach the deterministic scan), so the first playable fret after the drawn position is somewhat over-represented (for example fret 4 for diminished root position on 6-5-4: 19% of the prompts instead of 12.5%). Not changed; listed as a deferred minor in the plan.
```

- [ ] **Step 3: Fill the Progress log of this plan**

In this file, keep the `Plan | written` row of the Progress log and add one row per task, using the real commit hashes from `git log --oneline -5`:

```text
| 2026-10-20 | Task 1 | done (<hash>) | string sets and checkAnswer in the core: promptStringSet, the generatePrompt filter, checkAnswer; suite 29 files / 852 tests |
| 2026-10-20 | Task 2 | done (<hash>) | "Grupo de cuerdas" setting in the panel; suite 29 / 855 |
| 2026-10-20 | Task 3 | done (<hash>) | click answers, "Comprobar", scoring, status line, Spanish guard; suite 29 / 876 |
| 2026-10-20 | Task 4 | done (this commit) | STATUS.md, spec status and section 9; owner acceptance pending |
```

- [ ] **Step 4: Full verification**

Run: `npm test` (expected: 29 files, 876 tests pass), `npx tsc --noEmit` (no output), `npm run build` (ok), `git status --short` (only the three docs files modified).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/STATUS.md docs/superpowers/specs/2026-10-20-practice-clicks-design.md docs/superpowers/plans/2026-10-20-practice-clicks.md
git commit -m "docs: record practice string sets and click answers state and owner checks"
```

### Owner acceptance checklist (agents cannot do this)

1. `npm run dev`, open "Práctica". You see the prompt, the buttons `Comprobar`, `Mostrar respuesta` and `Siguiente` (no `Acerté` or `Fallé`), the score, a line that reads "Marca en el diapasón las tres notas de la tríada y pulsa «Comprobar».", the fretboard, and three groups of options: `Tipos de acorde`, `Inversiones` and `Grupo de cuerdas` (`Cuerdas 6-5-4`, `Cuerdas 5-4-3`, `Cuerdas 4-3-2`, `Cuerdas 3-2-1`, all on).
2. Click the three notes of the triad the prompt asks for (the root is on the string and fret the prompt names). Each click draws a plain dot without a letter; a second click on a dot removes it; a fourth click does nothing. `Comprobar` turns on only with three dots. Press it: "Correcto." for the right notes, "Incorrecto. Corrige las notas y vuelve a comprobar, o pulsa «Mostrar respuesta»." otherwise. After "Correcto." the board stops answering clicks until `Siguiente`.
3. Play the triad on your guitar first and then click it: does the shape you play count as correct (the notes, the strings and the bass note)? Try the same triad one zone higher (any other place with the same notes on the same strings): it counts too. On 24 frets the octave copy counts. Does that feel right?
4. Click an open string (the circle area left of the nut): the dot appears there and counts as fret 0. Check a prompt whose triad has an open string (for example `Cuerda 6 (E), nota G`, major, root position: 3 / 2 / open).
5. Press `Mostrar respuesta` before checking: the chord, the notes, the bass and the pink rings appear, your dots disappear, and "Aciertos" counts one miss. After a miss, correct the dots and check again: "Aciertos" does not change. Is this scoring what you want (STATUS question 35)?
6. In `Grupo de cuerdas` leave only `Cuerdas 3-2-1` and press `Siguiente` a few times: every prompt asks for a triad on the three thinnest strings (the prompt names string 3, 2 or 1). Try each set alone and a mix. You cannot clear the last one.
7. Is the board in a good place (under the buttons, above the answer details and the settings, STATUS question 37)? Would a hint after a miss help (question 34)? Should the dots show their names after a correct check (question 36)?
8. Read all the Spanish texts aloud for typos or regional forms (the instruction, the two results, the button, the group name).

---

## Progress log

| Date | Item | Status | Notes |
|---|---|---|---|
| 2026-10-20 | Plan | written | Baseline on feat/practice-clicks: 29 test files, 823 tests passing |
| 2026-10-20 | Task 1 | done (e191d8c) | string sets and checkAnswer in the core: promptStringSet, the generatePrompt filter, checkAnswer; suite 29 files / 852 tests |
| 2026-10-20 | Task 2 | done (c4fef51) | "Grupo de cuerdas" setting in the panel; suite 29 / 855 |
| 2026-10-20 | Task 3 | done (386f07e) | click answers, "Comprobar", scoring, status line, Spanish guard; suite 29 / 876 |
| 2026-10-20 | Task 4 | done (384e0fc) | STATUS.md, spec status and section 9; owner acceptance pending |

### Rulings made during planning

- **Four tasks.** The core (pure, testable alone), the string-set setting (small, a reviewer can approve it without the click flow), the click answers (the panel, its text, the Spanish guard and the App test share one task because the replaced `Acerté / Fallé` buttons are pressed by the guard test, so the suite would be red between two commits), documentation. Cost if wrong: none.
- **The check does not need a prompt "fret".** `checkAnswer` uses the prompt's string and inversion only: any valid shape with the root on that string, in any zone, is correct, which is the spec's "zone of the neck is flexible". Cost if wrong: one filter.
- **A new click clears an old result.** After "Incorrecto." the notes the owner edits no longer match the message, so the instruction returns; an ignored fourth click leaves the message alone. Cost if wrong: one line in `toggleMark`.
- **Reveal.** "Mostrar respuesta" empties the status line (the answer is on screen) unless the check was correct, where "Correcto." stays; it stays available after a correct check (the spec only disables clicking and "Comprobar"). Cost if wrong: one condition.
- **Hidden marks.** Notes marked on a 24-fret board are hidden and ignored when the board shows 12 frets, and dropped by the next click; when the board shrinks and hides some of them, they are pruned for good, the check result returns to the instruction and the score is untouched (review fix after Task 4). Cost if wrong: remove the pruning.
- **Layout.** The fretboard moves under the status line (above the answer details and the settings groups) so the owner clicks and reads the result in one view. Cost if wrong: move one element (STATUS question 37).
- **Spanish guard cost.** The guard loop over prompts shrinks from 60 to 40 and gets a 30 second timeout: each prompt now renders 78 hit targets and runs four scans, about 3 seconds in all. Cost if wrong: raise the count.
- **No `aria-pressed` yet.** The hit targets keep the existing `Fretboard` names and carry no marked state; see the deferred minors.

### Questions for the owner

1. Hint after a miss? (STATUS 34)
2. Should a reveal before any check count as a miss? (STATUS 35)
3. Should the marked notes show names after a correct check? (STATUS 36)
4. Is the new board position right? (STATUS 37)

### Deferred minors (not planned)

- Screen readers: the 78 hit targets are tab stops (as in the detector) and do not say whether a position is marked; a roving tabindex or `aria-pressed` and a live count ("2 de 3 notas marcadas") would help.
- The deterministic scan of `generatePrompt` slightly favours the first playable fret after the drawn position when only one type, one inversion and one string set are enabled (fret 4 appears in 19% of the diminished root-position prompts on 6-5-4 instead of 12.5%); a larger redraw limit or a uniform pick among the acceptable prompts would remove it.
- `promptStringSet` and `checkAnswer` recompute `triadVoicing` and `triadShapes` on every call; the costs are negligible (a few milliseconds for 1248 shape checks) but a memo would be easy.
- Marked notes may be spread over several string sets; only the final check tells the owner it is wrong.
- Reveal clears the owner's dots, so she cannot compare her answer with the right one on the same board.
- Marked notes expose no pressed state to assistive technology: the hit targets lack `aria-pressed` (needs a `selected` prop on `Fretboard`), and keyboard users tab through 78 (12 frets) or 150 (24 frets) hit targets before reaching the settings.
- After a correct check by keyboard, "Comprobar" becomes disabled while focused, so focus drops to the body; move focus to "Siguiente".
- The deterministic fallback scan of `generatePrompt` over-represents the first playable fret for the narrowest settings (19.8% against 12.5% in the worst case); pick uniformly among the acceptable candidates.
- The `spanish.test.tsx` walk clicks `hits[0, 13, 26]`, assuming string-major order; click by aria-label instead.
- `PracticePanel` has 6 `useState` hooks (plus the fret-count tracker); a `useReducer` would fit better later.
- The third near-identical settings fieldset suggests extracting a `CheckboxGroup` component.
- The phone-width limits (no viewport meta tag, small hit targets) predate this branch.
