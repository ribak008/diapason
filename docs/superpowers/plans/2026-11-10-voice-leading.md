# Voice-Leading Practice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Conducción de voces" tab where the owner marks a whole random triad progression on one string set, checks it once, and gets per-change feedback (closest movement, frets per voice, common notes, a recommended voicing) plus plucked-string playback of their progression and the recommended one.

**Architecture:** Pure logic in `src/core`: the repertoire and prompt (`progressions.ts`) and the judging by fret distance (`voiceLeading.ts`), both built on a generalized `triadShapes` that accepts a key-spelled chord. In `src/ui`: a pure Karplus-Strong sample generator and a chord player behind a `ChordPlayer` interface (Intervalos keeps its `NotePlayer` untouched), pure helpers for the marks and for the board views, a text module for every Spanish string, and the `VoiceLeadingPanel` tab. Settings and score live in `App` state.

**Tech Stack:** Vite, React 19, TypeScript, Vitest (node by default; component tests opt into jsdom with `// @vitest-environment jsdom`), Web Audio API (no new dependencies, no audio files).

**Spec:** [docs/superpowers/specs/2026-11-10-voice-leading-design.md](../specs/2026-11-10-voice-leading-design.md)

## Global Constraints

- Branch: `feat/voice-leading`, created from `main`.
- Strict TDD: every task writes the failing test first, runs it to see it fail, then implements.
- Code, comments, identifiers, test titles, docs and commit messages in English; UI copy in neutral Spanish with "tú", never voseo; exact copy as given in this plan (taken from the spec).
- Conventional commits. **No `Co-Authored-By` or AI attribution lines** (owner rule in the global CLAUDE.md; it overrides any harness default).
- `src/core` stays free of React/DOM. Component tests start with `// @vitest-environment jsdom`; jsdom has no `AudioContext`, so component tests inject a fake player.
- Triads only: major, minor, diminished. Validity is exactly the Práctica rule: a closed triad on the three strings of the set (pitch rising string to string, span at most `MAX_TRIAD_SPAN` = 4), any inversion and position within frets `0..fretCount`.
- Distance of a change = sum over the three strings of `|fret difference|`; every candidate with the minimum counts as correct (ties accepted).
- Chord names are spelled from the key (letter-faithful, double accidentals allowed), never with Práctica's `rootNameFor`.
- Only this tab gets the plucked (Karplus-Strong) sound; `src/ui/audioPlayer.ts` and Intervalos are not edited.
- New UI copy must pass the no-English guard in `src/app/spanish.test.tsx`.
- Reuse existing tokens in `src/app/styles.css` (`--dot`, `--accent`, `--mark`, `--muted`, `--line`); no new colour values.

## Review Focus

1. Switching 24 → 12 frets mid-prompt, with marks above fret 12 or a prompt that only fits on 24 frets: no stale dots, no crash; the marks and the check are cleared, the prompt is replaced only if it no longer fits; the score is untouched (Task 8).
2. Clicking a string outside the set, a second fret on a string that has a note, or the same fret again: ignored / moves the note / removes it; a chord never holds more than three notes (Task 6, Task 8).
3. Pressing "Siguiente" or "Repetir progresión" while a progression is sounding, or leaving the tab: the sound stops, the player is disposed on unmount (Task 4, Task 8).
4. Keys with double accidentals (D# minor: the harmonic V is `A#` with `C##`): names, lines and the guard stay correct (Task 2, Task 5, Task 9).
5. "Siguiente" never shows the same prompt (key, progression, string set, first inversion) twice in a row, even with a constant random source (Task 2).

---

### Task 1: Triad shapes for a key-spelled chord

**Files:**
- Modify: `src/core/practice.ts` (`triadShapes`, `byLowestFret`)
- Test: `src/core/practice.test.ts` (new `describe('chordTriadShapes')`)

**Interfaces:**
- Produces (in `practice.ts`):
  - `chordTriadShapes(chord: HarmonyChord, lowestString: number, fretCount: 12 | 24): readonly TriadShape[]` — same enumeration, order and empty-array rule as `triadShapes`, but the tones come from `chord.tones` (expects a triad: `[root, third, fifth]`).
  - `triadShapes(...)` keeps its signature and becomes `chordTriadShapes(buildChord(rootNameFor(rootPitchClass, quality), quality), lowestString, fretCount)`.
  - `compareTriadShapes(a: TriadShape, b: TriadShape): number` — the `byLowestFret` rule on shapes: lowest fret, then highest fret, then the fret of the lowest string, then the middle string. "Lower shape" everywhere in this plan means "sorts first by this comparator".

- [ ] **Step 1: Create the branch and commit the spec and plan**

Run: `git switch -c feat/voice-leading` (from `main`), then `git add docs/superpowers/specs/2026-11-10-voice-leading-design.md docs/superpowers/plans/2026-11-10-voice-leading.md && git commit -m "docs: add the voice-leading spec and plan"`. Expected: on the new branch, tree clean. Run `npx vitest run` once and note the baseline file and test counts.

- [ ] **Step 2: Write the failing tests**

```ts
describe('chordTriadShapes', () => {
  it('spells the tones from the given chord, not with the Práctica root spelling', () => {
    const aSharp = buildChord('A#', 'maj'); // the harmonic V of D# minor
    const shapes = chordTriadShapes(aSharp, 3, 12);
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes[0]?.tones.map((t) => t.note)).toEqual(['A#', 'C##', 'E#']);
  });
  it('finds the same positions as triadShapes for the same pitch classes', () => {
    const positions = (s: readonly TriadShape[]) => s.map((x) => [x.inversion, x.positions.map((p) => p.fret)]);
    expect(positions(chordTriadShapes(buildChord('C', 'maj'), 3, 24))).toEqual(positions(triadShapes(0, 'maj', 3, 24)));
  });
  it('lists C major first inversion on strings 3-2-1 as frets 9, 8, 8 only within 12 frets', () => {
    const first = chordTriadShapes(buildChord('C', 'maj'), 3, 12).filter((s) => s.inversion === 'first');
    expect(first.map((s) => s.positions.map((p) => p.fret))).toEqual([[9, 8, 8]]);
  });
  it('orders shapes by the lowest fret first', () => {
    const [a, b] = chordTriadShapes(buildChord('G', 'maj'), 3, 12).filter((s) => s.inversion !== 'first'); // [12,12,10] root, [7,8,7] second
    expect(compareTriadShapes(b!, a!)).toBeLessThan(0);
  });
  it('gives nothing for a string set outside TRIAD_STRING_SETS', () => {
    expect(chordTriadShapes(buildChord('C', 'maj'), 4, 12)).toEqual([]);
  });
});
```

- [ ] **Step 3: Run to verify failure**

Run: `npx vitest run src/core/practice.test.ts` — Expected: FAIL (`chordTriadShapes` / `compareTriadShapes` not exported).

- [ ] **Step 4: Implement** the two exports and the delegation in `practice.ts`; `byLowestFret` stays for candidates and `compareTriadShapes` applies the same rule to `positions[*].fret`.

- [ ] **Step 5: Run to verify pass**

Run: `npx vitest run src/core && npx tsc --noEmit` — Expected: PASS, every existing `triadShapes` / `checkAnswer` test unchanged.

- [ ] **Step 6: Commit**

```bash
git add src/core/practice.ts src/core/practice.test.ts
git commit -m "feat: enumerate closed triad shapes for a key-spelled chord"
```

---

### Task 2: Progression repertoire and prompt (pure)

**Files:**
- Create: `src/core/progressions.ts`
- Test: `src/core/progressions.test.ts`

**Interfaces:**
- Consumes: `getDegrees` (and `HarmonyChord`, `buildChord`) from `./harmony`; `getKey`, `KeyMode` from `./keys`; `chordTriadShapes`, `PRACTICE_INVERSIONS`, `PracticeInversion`, `TRIAD_STRING_SETS` from `./practice`.
- Produces:
  - `interface ProgressionStep { readonly degree: number /* 1..7 */; readonly major?: true /* harmonic-minor V: built as a major triad on that degree */ }`
  - `interface Progression { readonly id: string; readonly mode: KeyMode; readonly numerals: string; readonly style: string; readonly steps: readonly ProgressionStep[] }`
  - `PROGRESSIONS: readonly Progression[]` — exactly these ten, in this order (numerals use the en dash `–`, copied verbatim):

    | id | mode | numerals | style | steps |
    |---|---|---|---|---|
    | `major-classical` | major | `I–IV–V–I` | `típica de la música clásica` | 1,4,5,1 |
    | `major-pop` | major | `I–V–vi–IV` | `típica del pop` | 1,5,6,4 |
    | `major-fifties` | major | `I–vi–IV–V` | `típica de los años 50` | 1,6,4,5 |
    | `major-pop-minor-start` | major | `vi–IV–I–V` | `típica del pop` | 6,4,1,5 |
    | `major-jazz` | major | `ii–V–I` | `típica del jazz (aquí en tríadas)` | 2,5,1 |
    | `major-rock` | major | `I–IV–I–V` | `típica del rock y el folk` | 1,4,1,5 |
    | `minor-classical` | minor | `i–iv–V–i` | `típica de la música clásica (V mayor)` | 1,4,5*,1 |
    | `minor-pop` | minor | `i–VI–III–VII` | `típica del pop y el rock` | 1,6,3,7 |
    | `minor-andalusian` | minor | `i–VII–VI–V` | `la cadencia andaluza (V mayor)` | 1,7,6,5* |
    | `minor-jazz` | minor | `ii°–V–i` | `típica del jazz en menor (V mayor)` | 2,5*,1 |

    (`5*` = `{ degree: 5, major: true }`.)
  - `progressionChords(progression: Progression, keyPosition: number): readonly HarmonyChord[]` — each step is `getDegrees(keyPosition, mode)[degree - 1].triad`, or `buildChord(thatDegree.note, 'maj')` when `major`.
  - `interface VoiceLeadingSettings { readonly stringSets: readonly number[] }`, `DEFAULT_VOICE_LEADING_SETTINGS: VoiceLeadingSettings = { stringSets: TRIAD_STRING_SETS }`.
  - `interface VoiceLeadingPrompt { readonly keyPosition: number; readonly mode: KeyMode; readonly keyName: string /* getKey(...).name, e.g. "C mayor" */; readonly progression: Progression; readonly chords: readonly HarmonyChord[]; readonly stringSet: number; readonly firstInversion: PracticeInversion }`
  - `buildVoiceLeadingPrompt(keyPosition: number, mode: KeyMode, progressionId: string, stringSet: number, firstInversion: PracticeInversion): VoiceLeadingPrompt` (throws on an unknown id or a progression of the other mode).
  - `isVoiceLeadingPlayable(prompt: VoiceLeadingPrompt, fretCount: 12 | 24): boolean` — every chord has at least one shape in `chordTriadShapes(chord, stringSet, fretCount)` and chord 1 has one of `firstInversion`.
  - `generateVoiceLeadingPrompt(settings: VoiceLeadingSettings, fretCount: 12 | 24, random: () => number, previous?: VoiceLeadingPrompt): VoiceLeadingPrompt` — throws when `settings.stringSets` is empty. One draw = four `random()` calls in this order, each picked with `items[min(len - 1, floor(random() * len))]`: key index over 24 (0-11 = major positions 0-11, 12-23 = minor positions 0-11), progression among that mode's `PROGRESSIONS` (in table order), string set among `settings.stringSets`, inversion among `PRACTICE_INVERSIONS`. A draw is acceptable when playable and not equal to `previous` (same key position, mode, progression id, string set and inversion). Redraw up to 20 times like `generatePrompt` in `practice.ts`, then scan every combination deterministically (key index, progression, enabled string set, inversion; starting after the last draw, wrapping) and return the first acceptable one; throw only if none exists.

- [ ] **Step 1: Write the failing tests**

```ts
it('has the ten progressions of the repertoire, six major and four minor', () => {
  expect(PROGRESSIONS.map((p) => p.numerals)).toEqual([
    'I–IV–V–I', 'I–V–vi–IV', 'I–vi–IV–V', 'vi–IV–I–V', 'ii–V–I', 'I–IV–I–V',
    'i–iv–V–i', 'i–VI–III–VII', 'i–VII–VI–V', 'ii°–V–i',
  ]);
  expect(PROGRESSIONS.find((p) => p.id === 'minor-andalusian')?.style).toBe('la cadencia andaluza (V mayor)');
});
it('builds the chords from the key, with a major V in minor where marked', () => {
  const names = (id: string, position: number) =>
    progressionChords(PROGRESSIONS.find((p) => p.id === id)!, position).map((c) => c.name);
  expect(names('major-classical', 0)).toEqual(['C', 'F', 'G', 'C']);
  expect(names('major-jazz', 0)).toEqual(['Dm', 'G', 'C']);
  expect(names('minor-classical', 0)).toEqual(['Am', 'Dm', 'E', 'Am']);
  expect(names('minor-pop', 0)).toEqual(['Am', 'F', 'C', 'G']);
  expect(names('minor-andalusian', 0)).toEqual(['Am', 'G', 'F', 'E']);
  expect(names('minor-jazz', 0)).toEqual(['Bdim', 'E', 'Am']);
});
it('spells the harmonic V letter-faithfully in D# minor', () => {
  const chords = progressionChords(PROGRESSIONS.find((p) => p.id === 'minor-classical')!, 6);
  expect(chords.map((c) => c.name)).toEqual(['D#m', 'G#m', 'A#', 'D#m']);
  expect(chords[2]?.tones.map((t) => t.note)).toEqual(['A#', 'C##', 'E#']);
});
it('builds a prompt with the key name as the app writes it', () => {
  const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
  expect(prompt.keyName).toBe('C mayor');
  expect(prompt.chords.map((c) => c.name)).toEqual(['C', 'F', 'G', 'C']);
});
it('draws key, progression, string set and inversion in that order', () => {
  const values = [0, 0, 0.9, 0.4];
  let i = 0;
  const p = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => values[i++]!);
  expect([p.keyPosition, p.mode, p.progression.id, p.stringSet, p.firstInversion]).toEqual([0, 'major', 'major-classical', 3, 'first']);
});
it('only uses enabled string sets and always returns a playable prompt', () => {
  const random = lcg(3);
  for (let n = 0; n < 200; n++) {
    const p = generateVoiceLeadingPrompt({ stringSets: [0, 2] }, 12, random);
    expect([0, 2]).toContain(p.stringSet);
    expect(isVoiceLeadingPlayable(p, 12)).toBe(true);
  }
});
it('never repeats the previous prompt, even with a constant random source', () => {
  const first = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => 0);
  const second = generateVoiceLeadingPrompt(DEFAULT_VOICE_LEADING_SETTINGS, 12, () => 0, first);
  expect(samePrompt(first, second)).toBe(false); // local helper comparing the five fields
});
it('rejects a prompt whose forced first inversion has no shape in the visible frets', () => {
  // Find one by scanning all keys/progressions/sets with fretCount 12 where isVoiceLeadingPlayable is false
  // but true with 24; assert at least one exists and that generate never returns it on 12 frets.
});
it('refuses empty string-set settings', () => {
  expect(() => generateVoiceLeadingPrompt({ stringSets: [] }, 12, () => 0)).toThrow();
});
```

(`lcg(seed)` is the same linear congruential helper as `seeded` in `src/app/spanish.test.tsx`; define it locally.)

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/progressions.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement** `src/core/progressions.ts` with the exports above.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/progressions.ts src/core/progressions.test.ts
git commit -m "feat: add the progression repertoire and the voice-leading prompt"
```

---

### Task 3: Judging by fret distance (pure)

**Files:**
- Create: `src/core/voiceLeading.ts`
- Test: `src/core/voiceLeading.test.ts`

**Interfaces:**
- Consumes: `VoiceLeadingPrompt` (Task 2); `chordTriadShapes`, `compareTriadShapes`, `TriadShape` (Task 1); `FretPosition`, `noteAt` from `./fretboard`; `midiToFrequency` from `./intervalPractice`.
- Produces:
  - `type ChordMarks = readonly (number | null)[]` — length 3, the fret marked on each string of the set (slot 0 = lowest string), `null` = no note.
  - `marksToPositions(marks: ChordMarks, stringSet: number): FretPosition[]` — only the non-null slots, lowest string first.
  - `interface VoiceMove { readonly string: number; readonly from: number; readonly to: number; readonly delta: number /* to - from */ }`
  - `voiceMoves(from: TriadShape, to: TriadShape): readonly VoiceMove[]` (lowest string first) and `movementTotal(from: TriadShape, to: TriadShape): number` (sum of `|delta|`).
  - `closestShape(reference: TriadShape, candidates: readonly TriadShape[]): { readonly shape: TriadShape; readonly total: number }` — minimum `movementTotal`; ties go to the shape that sorts first by `compareTriadShapes`.
  - `interface ChangeResult { readonly index: number /* change from chord index to index + 1 */; readonly reference: TriadShape; readonly owner: TriadShape | undefined; readonly ownerTotal: number | undefined; readonly minimum: number; readonly recommended: TriadShape; readonly correct: boolean }`
  - `interface ProgressionResult { readonly chords: readonly (TriadShape | undefined)[] /* the owner's valid shape per chord */; readonly changes: readonly ChangeResult[]; readonly correct: boolean; readonly recommendedChain: readonly TriadShape[] }`
  - `judgeProgression(prompt: VoiceLeadingPrompt, marks: readonly ChordMarks[], fretCount: 12 | 24): ProgressionResult`
  - `chordFrequencies(positions: readonly FretPosition[]): number[]` — `midiToFrequency(noteAt(string, fret).pitch)` per position.
- Rules (spec 4.3, decided precisely):
  - Owner's chord i is valid when its three marks equal the positions of one shape in `chordTriadShapes(chords[i], stringSet, fretCount)`; for chord 0 that shape must also have `inversion === firstInversion` (a right chord in the wrong inversion counts as invalid chord 1).
  - Recommended voicing of chord 0 when invalid: the first shape of `firstInversion` in `chordTriadShapes` order.
  - For change i: `reference` = owner's chord i if valid, else the recommended voicing of chord i (chord 0: as above; chord i > 0: `changes[i - 1].recommended`). `closestShape(reference, all shapes of chord i + 1)` gives `minimum` and `recommended`. `owner` / `ownerTotal` = owner's chord i + 1 if valid and its total from `reference`. `correct = owner !== undefined && ownerTotal === minimum`.
  - `correct` (progression) = chord 0 valid and every change correct.
  - `recommendedChain[0]` = owner's chord 0 if valid, else its recommended voicing; `recommendedChain[i + 1] = closestShape(recommendedChain[i], shapes of chord i + 1).shape`.

Worked example used by the tests (C major `I–IV–V–I`, strings 3-2-1 = set 3, first inversion, 12 frets; frets listed lowest string first): C first inversion is only `[9,8,8]`; from it the F shapes cost `[10,10,8]` 3, `[5,6,5]` 9, `[2,1,1]` 21; from `[10,10,8]` the G shapes cost `[7,8,7]` 6, `[12,12,10]` 6, `[4,3,3]` 18; from `[7,8,7]` the C shapes cost `[9,8,8]` 3, `[5,5,3]` 9, `[0,1,0]` 21; from `[4,3,3]` they cost `[5,5,3]` 3, `[0,1,0]` 9, `[9,8,8]` 15.

- [ ] **Step 1: Write the failing tests**

```ts
const prompt = buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first');
const frets = (s: TriadShape | undefined) => s?.positions.map((p) => p.fret);
const judge = (...marks: ChordMarks[]) => judgeProgression(prompt, marks, 12);

it('accepts the closest path and totals the frets of each change', () => {
  const r = judge([9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]);
  expect(r.correct).toBe(true);
  expect(r.changes.map((c) => [c.ownerTotal, c.minimum, c.correct])).toEqual([[3, 3, true], [6, 6, true], [3, 3, true]]);
  expect(r.changes[0] && voiceMoves(r.changes[0].reference, r.changes[0].owner!).map((m) => m.delta)).toEqual([1, 2, 0]);
});
it('accepts a shape tied for the shortest movement and recommends the lower one', () => {
  const r = judge([9, 8, 8], [10, 10, 8], [12, 12, 10], [9, 8, 8]);
  expect(r.changes[1]?.correct).toBe(true);
  expect(frets(r.changes[1]?.recommended)).toEqual([7, 8, 7]);
});
it('marks a longer change wrong and recommends the closest shape', () => {
  const r = judge([9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]);
  expect(r.changes[1]).toMatchObject({ ownerTotal: 18, minimum: 6, correct: false });
  expect(frets(r.changes[1]?.recommended)).toEqual([7, 8, 7]);
  expect(r.correct).toBe(false);
});
it('judges the next change from the owner\'s own previous chord, so one mistake does not cascade', () => {
  const r = judge([9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]);
  expect(r.changes[2]).toMatchObject({ ownerTotal: 3, minimum: 3, correct: true });
});
it('treats wrong notes as an invalid chord and judges the next change from the recommended voicing', () => {
  const r = judge([9, 8, 8], [10, 10, 8], [7, 8, 8], [9, 8, 8]);
  expect(r.chords[2]).toBeUndefined();
  expect(r.changes[1]?.correct).toBe(false);
  expect(frets(r.changes[2]?.reference)).toEqual([7, 8, 7]);
  expect(r.changes[2]?.correct).toBe(true);
});
it('requires the forced inversion on the first chord and then starts from its lowest shape', () => {
  const r = judge([5, 5, 3], [10, 10, 8], [7, 8, 7], [9, 8, 8]); // C in root position
  expect(r.chords[0]).toBeUndefined();
  expect(frets(r.changes[0]?.reference)).toEqual([9, 8, 8]);
  expect(r.changes[0]?.correct).toBe(true);
  expect(r.correct).toBe(false);
  expect(r.recommendedChain.map(frets)).toEqual([[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]]);
});
it('builds the recommended chain from the owner\'s valid first chord, each step the closest to the previous one', () => {
  expect(judge([9, 8, 8], [5, 6, 5], [4, 3, 3], [0, 1, 0]).recommendedChain.map(frets))
    .toEqual([[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]]);
});
it('counts octave copies above fret 12 as candidates on 24 frets', () => {
  const r = judgeProgression(prompt, [[21, 20, 20], [22, 22, 20], [19, 20, 19], [21, 20, 20]], 24);
  expect(r.chords.every((c) => c !== undefined)).toBe(true);
  expect(judgeProgression(prompt, [[21, 20, 20], [22, 22, 20], [19, 20, 19], [21, 20, 20]], 12).chords[0]).toBeUndefined();
});
it('treats an incomplete chord as invalid', () => {
  expect(judge([9, 8, null], [10, 10, 8], [7, 8, 7], [9, 8, 8]).chords[0]).toBeUndefined();
});
it('maps marks to positions and positions to frequencies', () => {
  expect(marksToPositions([9, null, 8], 3)).toEqual([{ string: 3, fret: 9 }, { string: 5, fret: 8 }]);
  expect(chordFrequencies(marksToPositions([9, 8, 8], 3))).toEqual([64, 67, 72].map(midiToFrequency));
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/voiceLeading.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement** `src/core/voiceLeading.ts` with the exports and rules above.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/voiceLeading.ts src/core/voiceLeading.test.ts
git commit -m "feat: judge voice-leading changes by the frets each voice moves"
```

---

### Task 4: Plucked-string chord player

**Files:**
- Create: `src/ui/karplusStrong.ts`, `src/ui/pluckPlayer.ts`
- Test: `src/ui/karplusStrong.test.ts`, `src/ui/pluckPlayer.test.ts` (node environment, hand-written fake context in the style of `src/ui/audioPlayer.test.ts`)

**Interfaces:**
- Produces in `karplusStrong.ts`:
  - `PLUCK_DECAY = 0.996`, `PLUCK_FADE_SECONDS = 0.03`.
  - `pluckSamples(hz: number, sampleRate: number, seconds: number, random: () => number): Float32Array` — Karplus-Strong:

    ```ts
    const period = Math.max(2, Math.round(sampleRate / hz));
    const ring = Float32Array.from({ length: period }, () => random() * 2 - 1);
    const out = new Float32Array(Math.round(seconds * sampleRate));
    for (let n = 0; n < out.length; n++) {
      const i = n % period;
      out[n] = ring[i]!;
      ring[i] = PLUCK_DECAY * 0.5 * (ring[i]! + ring[(i + 1) % period]!);
    }
    // then multiply the last round(PLUCK_FADE_SECONDS * sampleRate) samples by a linear ramp down to 0
    ```
- Produces in `pluckPlayer.ts`:
  - `interface ChordPlayer { playChords(chords: readonly (readonly number[])[]): void; stop(): void; dispose(): void }` — each inner array is the frequencies of one chord sounded together; an empty inner array is a silent slot (the pause between two progressions).
  - `CHORD_SECONDS = 1`, `CHORD_GAP_SECONDS = 0.2`, `NOTE_GAIN = 0.25`.
  - `createPluckPlayer(createContext?: () => AudioContext, random?: () => number): ChordPlayer | null` — same `null` / resume / dispose contract as `createWebAudioPlayer`. `playChords` calls `stop()`, then with `t0 = currentTime + 0.05` schedules chord `k` at `t0 + k * (CHORD_SECONDS + CHORD_GAP_SECONDS)`: per frequency, `createBuffer(1, length, context.sampleRate)` filled via `getChannelData(0).set(pluckSamples(hz, context.sampleRate, CHORD_SECONDS, random))`, a `createBufferSource()` with that buffer into its own gain (`NOTE_GAIN`) into `destination`, `start(when)`, disconnect both `onended`. `stop()` fades every active note out like `audioPlayer.ts` (cancel, set current value, linear ramp to 0 in 0.015 s, `source.stop(now + 0.02)`, inside `try`) and forgets them.

- [ ] **Step 1: Write the failing tests**

`karplusStrong.test.ts`:
```ts
it('starts with one period of noise and has the requested length', () => {
  const s = pluckSamples(1000, 8000, 1, () => 0.75); // period 8, noise 0.5
  expect(s.length).toBe(8000);
  expect([...s.slice(0, 8)]).toEqual(Array(8).fill(0.5));
  expect(s[8]).toBeCloseTo(0.996 * 0.5, 6);
});
it('decays, stays within [-1, 1] and ends silent', () => {
  const s = pluckSamples(220, 8000, 1, lcg(5));
  const energy = (from: number) => s.slice(from, from + 36).reduce((a, x) => a + x * x, 0);
  expect(energy(7000)).toBeLessThan(energy(0));
  expect(s.every((x) => Math.abs(x) <= 1)).toBe(true);
  expect(s[s.length - 1]).toBe(0);
});
it('is deterministic for the same random source', () => {
  expect(pluckSamples(330, 8000, 0.5, lcg(9))).toEqual(pluckSamples(330, 8000, 0.5, lcg(9)));
});
```

`pluckPlayer.test.ts` (fake context: `currentTime = 10`, `sampleRate = 8000`, records buffers, sources with `start`/`stop` times and `disconnect`, gains, `resume`/`close` calls):
```ts
it('returns null when no AudioContext exists', () => { expect(createPluckPlayer(() => { throw new Error('no'); })).toBeNull(); });
it('starts the notes of a chord together and each chord one slot after the previous', () => {
  player.playChords([[220, 277, 330], [247, 311, 370]]);
  expect(fake.sources.map((s) => s.startedAt)).toEqual([10.05, 10.05, 10.05, 11.25, 11.25, 11.25].map((t) => expect.closeTo(t, 6)));
});
it('leaves a silent slot for an empty chord', () => {
  player.playChords([[220], [], [330]]);
  expect(fake.sources.map((s) => s.startedAt)).toEqual([expect.closeTo(10.05, 6), expect.closeTo(12.45, 6)]);
});
it('fills each buffer with plucked samples at the context rate', () => { /* buffer length 8000, first sample within [-1, 1] and not all zero */ });
it('fades out and stops the previous progression when a new one starts', () => { /* playChords twice: first sources stopped, gains ramped to 0 */ });
it('resumes a suspended context and survives a rejected resume', async () => { /* as in audioPlayer.test.ts */ });
it('dispose() closes the context once, even when called twice or when close rejects', async () => { /* as in audioPlayer.test.ts */ });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/karplusStrong.test.ts src/ui/pluckPlayer.test.ts` — Expected: FAIL (modules missing).

- [ ] **Step 3: Implement** both files as specified. Do not import from or modify `audioPlayer.ts`.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui && npx tsc --noEmit` — Expected: PASS (the `audioPlayer` tests unchanged).

- [ ] **Step 5: Commit**

```bash
git add src/ui/karplusStrong.ts src/ui/karplusStrong.test.ts src/ui/pluckPlayer.ts src/ui/pluckPlayer.test.ts
git commit -m "feat: add a Karplus-Strong plucked-string chord player"
```

---

### Task 5: Voice-leading text

**Files:**
- Create: `src/ui/voiceLeadingText.ts`
- Test: `src/ui/voiceLeadingText.test.ts`

**Interfaces:**
- Consumes: `VoiceLeadingPrompt` (Task 2); `ChangeResult`, `voiceMoves` (Task 3); `INVERSION_NAMES`, `stringSetLabel` from `./practiceText`.
- Produces (exact copy):
  - `progressionTitle(prompt): string` — chord names joined by `' – '`: `C – F – G – C`.
  - `progressionSubtitle(prompt): string` — `${numerals} · ${style} · ${keyName}`: `I–IV–V–I · típica de la música clásica · C mayor`.
  - `stringSetLine(prompt): string` — `${stringSetLabel(set)} · empieza en ${chord1} en ${INVERSION_NAMES[inv]}`: `Cuerdas 3-2-1 · empieza en C en primera inversión`.
  - `VOICE_LEADING_REMINDER = 'Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.'`
  - `firstChordLine(prompt): string` — `El primer acorde debía ser C en primera inversión.`
  - `changeLine(prompt, change: ChangeResult): string`, three forms (`→` between names; `traste` when the number is 1, else `trastes`):
    - owner's chord `index + 1` invalid: `Tu ${ORDINALS[index + 1]} acorde no es ${name}.` with `ORDINALS = ['primer', 'segundo', 'tercer', 'cuarto']` — `Tu tercer acorde no es G.`
    - correct: `${from} → ${to}: correcto. ${moves}. Total: ${n} ${unit}.` where `moves` lists `voiceMoves(reference, owner)` lowest string first, each named by the reference tone's note on that string: `X sube N`, `X baja N`, or `X se queda`; only the first number gets its unit — `C → F: correcto. E sube 1 traste, G sube 2, C se queda. Total: 3 trastes.`
    - wrong: `${from} → ${to}: tu ${to} movía ${n} ${unit} en total; la más cercana mueve ${m} (${to} en ${INVERSION_NAMES[recommended.inversion]}).` — `F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).`
  - `stepLabel(name: string, state: 'open' | 'complete' | 'correct' | 'incorrect'): string` — `C`, `C ✓`, `C ✓`, `C ✗`.
  - `boardLegend(fromName: string, toName: string, withRecommended: boolean): string` — `Contorno discontinuo: tu F. Puntos llenos: tu G.` + (` Azul: la más cercana.` when `withRecommended`) + ` Círculo rosa: notas que se quedan.`
  - Button and heading copy as constants: `CHECK_PROGRESSION = 'Comprobar progresión'`, `REPEAT_PROGRESSION = 'Repetir progresión'`, `LISTEN_MINE = 'Escuchar la mía'`, `LISTEN_RECOMMENDED = 'Escuchar la recomendada'`, `RECOMMENDED_TAG = 'La más cercana'`.

- [ ] **Step 1: Write the failing tests** — one `it` per function asserting the exact strings above on the Task 3 worked example (`buildVoiceLeadingPrompt(0, 'major', 'major-classical', 3, 'first')` judged with `[9,8,8], [10,10,8], [4,3,3], [5,5,3]` and with `[9,8,8], [10,10,8], [7,8,8], [9,8,8]`), plus:

```ts
it('describes a change where voices go down and up', () => {
  const r = judgeProgression(prompt, [[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]], 12);
  expect(changeLine(prompt, r.changes[1]!)).toBe('F → G: correcto. F baja 3 trastes, A baja 2, C baja 1. Total: 6 trastes.');
  expect(changeLine(prompt, r.changes[2]!)).toBe('G → C: correcto. D sube 2 trastes, G se queda, B sube 1. Total: 3 trastes.');
});
it('puts the unit on the first number even when the first voice stays', () => { /* build a change whose first delta is 0 via a hand-made ChangeResult; expect "X se queda, Y sube 1 traste, ..." */ });
it('keeps double accidentals of the key in the title', () => {
  expect(progressionTitle(buildVoiceLeadingPrompt(6, 'minor', 'minor-classical', 0, 'root'))).toBe('D#m – G#m – A# – D#m');
});
it('uses posición fundamental for a root-position start', () => {
  expect(stringSetLine(buildVoiceLeadingPrompt(0, 'major', 'major-classical', 0, 'root'))).toBe('Cuerdas 6-5-4 · empieza en C en posición fundamental');
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/voiceLeadingText.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** `src/ui/voiceLeadingText.ts`.

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/voiceLeadingText.test.ts && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/voiceLeadingText.ts src/ui/voiceLeadingText.test.ts
git commit -m "feat: add the Spanish text of the voice-leading practice"
```

---

### Task 6: Marking state (pure)

**Files:**
- Create: `src/ui/voiceLeadingMarks.ts`
- Test: `src/ui/voiceLeadingMarks.test.ts`

**Interfaces:**
- Consumes: `ChordMarks` (Task 3).
- Produces:
  - `emptyMarks(chordCount: number): readonly ChordMarks[]` — every chord `[null, null, null]`.
  - `isComplete(marks: ChordMarks): boolean` — three non-null frets.
  - `clickMark(all: readonly ChordMarks[], chordIndex: number, stringSet: number, string: number, fret: number): readonly ChordMarks[]` — `slot = string - stringSet`; a slot outside 0..2 returns `all` unchanged (same reference); the same fret again sets the slot to `null`; any other fret replaces it. Never mutates.
  - `nextActiveStep(all: readonly ChordMarks[], active: number): number` — the first incomplete chord after `active`, wrapping around; `active` if every chord is complete.
  - Auto-advance rule (used by the panel): after a click, if the active chord became complete with that click (it was incomplete before), the active step becomes `nextActiveStep(...)`; moving a note inside a complete chord does not advance.

- [ ] **Step 1: Write the failing tests**

```ts
it('places, moves and removes the one note of a string', () => {
  let m = emptyMarks(4);
  m = clickMark(m, 0, 3, 3, 9);
  expect(m[0]).toEqual([9, null, null]);
  m = clickMark(m, 0, 3, 3, 7);
  expect(m[0]).toEqual([7, null, null]);
  m = clickMark(m, 0, 3, 3, 7);
  expect(m[0]).toEqual([null, null, null]);
});
it('ignores strings outside the set', () => {
  const m = emptyMarks(4);
  expect(clickMark(m, 0, 3, 2, 5)).toBe(m);
});
it('never holds more than three notes per chord', () => {
  let m = emptyMarks(2);
  for (const [s, f] of [[3, 9], [4, 8], [5, 8], [5, 10], [4, 1]]) m = clickMark(m, 0, 3, s!, f!);
  expect(m[0]).toEqual([9, 1, 10]);
});
it('finds the next incomplete step after the active one, wrapping around', () => {
  const full = [9, 8, 8] as const;
  expect(nextActiveStep([full, [null, null, null], full, [null, null, null]], 0)).toBe(1);
  expect(nextActiveStep([[null, null, null], full, full, full], 3)).toBe(0);
  expect(nextActiveStep([full, full, full], 1)).toBe(1);
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/ui/voiceLeadingMarks.test.ts`: FAIL.
- [ ] **Step 3: Implement** `src/ui/voiceLeadingMarks.ts`.
- [ ] **Step 4: Run to verify pass** — `npx vitest run src/ui/voiceLeadingMarks.test.ts && npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/ui/voiceLeadingMarks.ts src/ui/voiceLeadingMarks.test.ts
git commit -m "feat: add the marking state of the voice-leading practice"
```

---

### Task 7: Board views, ghost dots and recommended dots

**Files:**
- Create: `src/ui/voiceLeadingBoard.ts`
- Modify: `src/ui/Fretboard.tsx` (new `ghosts` prop; `variant` appended to the dot class), `src/ui/highlights.ts` (export `toneLabel`; add `variant`), `src/app/styles.css` (after `.note-dot.root circle`, before the `.note-ring` rule)
- Test: `src/ui/voiceLeadingBoard.test.ts`, `src/ui/Fretboard.test.tsx` (two new tests)

**Interfaces:**
- Consumes: `VoiceLeadingPrompt` (Task 2); `ChordMarks`, `ChangeResult`, `marksToPositions` (Task 3); `DisplayMode`, `HighlightedPosition` from `./highlights`.
- Produces:
  - In `highlights.ts`: `export function toneLabel(tone: ChordTone, mode: DisplayMode): string` (existing body); `HighlightedPosition` gains `readonly variant?: 'recommended'`.
  - In `Fretboard.tsx`: `ghosts?: readonly FretPosition[]`, each drawn as `<circle className="ghost-dot" aria-hidden="true" r={DOT_RADIUS}>` keyed `ghost-${string}-${fret}`, after the shape outlines and before the dots; a dot's class is `note-dot ${role}` plus ` ${variant}` when set.
  - CSS: `.fretboard .ghost-dot { fill: none; stroke: var(--dot); stroke-width: 2; stroke-dasharray: 4 3; }` and `.fretboard .note-dot.recommended circle { fill: var(--accent); }` (the ring rule stays last).
  - In `voiceLeadingBoard.ts`:
    - `interface BoardView { readonly highlights: readonly HighlightedPosition[]; readonly ghosts: readonly FretPosition[]; readonly shapes: readonly FretboardShape[] }`
    - `positionLabel(chord: HarmonyChord, string: number, fret: number, mode: DisplayMode): { label: string; role: HighlightRole }` — the chord tone with that pitch class gives `toneLabel` and `root` for degree `1`; a non-tone gives `preferredNoteName(pc)` in `names` mode, `''` otherwise, role `other`.
    - `markingView(prompt, marks: readonly ChordMarks[], active: number, labelled: { mode: DisplayMode } | null): BoardView` — highlights = the active chord's marks (label `''`, role `other` when `labelled` is null, else `positionLabel` with the active chord); ghosts = the marks of `active - 1` (none for step 0); shapes `[]`.
    - `changeView(prompt, marks: readonly ChordMarks[], change: ChangeResult, mode: DisplayMode): BoardView` — ghosts = owner's chord `index` marks; highlights = owner's chord `index + 1` marks labelled, with `marked: true` on positions also in owner's chord `index` (common notes), then, when `!change.correct`, the recommended positions not already highlighted, labelled from the recommended shape's tones with `variant: 'recommended'`; shapes = `[{ label: RECOMMENDED_TAG, positions: recommended.positions }]` when wrong, else `[]`. One highlight per position (no duplicate React keys).

- [ ] **Step 1: Write the failing tests**

`Fretboard.test.tsx`:
```ts
it('draws ghost dots as dashed circles without labels', () => {
  const { container } = render(<Fretboard fretCount={12} highlights={[]} ghosts={[{ string: 3, fret: 9 }]} />);
  expect(container.querySelectorAll('.ghost-dot')).toHaveLength(1);
  expect(container.querySelectorAll('.note-dot')).toHaveLength(0);
});
it('adds the variant to the dot class', () => {
  const { container } = render(<Fretboard fretCount={12} highlights={[{ string: 3, fret: 9, label: 'E', role: 'other', variant: 'recommended' }]} />);
  expect(container.querySelector('.note-dot')?.getAttribute('class')).toBe('note-dot other recommended');
});
```

`voiceLeadingBoard.test.ts` (Task 3 prompt and marks):
```ts
it('shows the active chord unlabelled and the previous one as ghosts before the check', () => {
  const v = markingView(prompt, [[9, 8, 8], [10, 10, null], [null, null, null], [null, null, null]], 1, null);
  expect(v.highlights.map((h) => [h.string, h.fret, h.label])).toEqual([[3, 10, ''], [4, 10, '']]);
  expect(v.ghosts).toEqual([{ string: 3, fret: 9 }, { string: 4, fret: 8 }, { string: 5, fret: 8 }]);
});
it('has no ghosts on the first step and shows partial previous marks as ghosts', () => { /* active 0 -> ghosts []; active 2 with chord 1 = [10, null, null] -> one ghost */ });
it('labels marks after the check by the label mode, root distinguished', () => {
  const v = markingView(prompt, CORRECT_MARKS, 0, { mode: 'degrees' });
  expect(v.highlights.map((h) => [h.label, h.role])).toEqual([['3', 'other'], ['5', 'other'], ['1', 'root']]);
});
it('rings the common notes of a selected change', () => {
  const r = judgeProgression(prompt, CORRECT_MARKS, 12);
  const v = changeView(prompt, CORRECT_MARKS, r.changes[0]!, 'names');
  expect(v.highlights.filter((h) => h.marked).map((h) => [h.string, h.fret])).toEqual([[5, 8]]);
  expect(v.shapes).toEqual([]);
});
it('adds the recommended voicing of a wrong change in its own variant, once per position', () => {
  const marks = [[9, 8, 8], [10, 10, 8], [4, 3, 3], [5, 5, 3]] as const;
  const v = changeView(prompt, marks, judgeProgression(prompt, marks, 12).changes[1]!, 'names');
  expect(v.highlights.filter((h) => h.variant === 'recommended').map((h) => h.fret)).toEqual([7, 8, 7]);
  expect(new Set(v.highlights.map((h) => `${h.string}:${h.fret}`)).size).toBe(v.highlights.length);
  expect(v.shapes[0]?.label).toBe('La más cercana');
});
it('labels a wrong note by its name only in names mode', () => { /* positionLabel(G major chord, 5, 8, 'names') -> 'C'; 'degrees' -> '' */ });
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/ui/voiceLeadingBoard.test.ts src/ui/Fretboard.test.tsx`: FAIL.
- [ ] **Step 3: Implement** the three source changes and the CSS rules.
- [ ] **Step 4: Run to verify pass** — `npx vitest run src/ui && npx tsc --noEmit`: PASS (existing Fretboard and highlights tests unchanged).
- [ ] **Step 5: Commit**

```bash
git add src/ui/voiceLeadingBoard.ts src/ui/voiceLeadingBoard.test.ts src/ui/Fretboard.tsx src/ui/Fretboard.test.tsx src/ui/highlights.ts src/app/styles.css
git commit -m "feat: draw ghost and recommended dots for the voice-leading board"
```

---

### Task 8: The "Conducción de voces" panel

**Files:**
- Create: `src/ui/VoiceLeadingPanel.tsx`
- Modify: `src/ui/PracticePanel.tsx` (only `export` the existing `toggle` helper), `src/app/styles.css` (`.voice-leading`, `.voice-steps`, `.voice-step`, `.voice-step.is-active`, `.is-correct`, `.is-incorrect`, `.voice-results`, `.voice-legend`)
- Test: `src/ui/VoiceLeadingPanel.test.tsx`

**Interfaces:**
- Consumes: Tasks 2-7; `toggle` from `./PracticePanel`; `Fretboard`.
- Produces:
  - `interface VoiceLeadingScore { readonly correct: number; readonly total: number }`, `EMPTY_VOICE_LEADING_SCORE`.
  - `<VoiceLeadingPanel labelMode: DisplayMode; fretCount: 12 | 24; settings: VoiceLeadingSettings; onSettingsChange(s: VoiceLeadingSettings): void; score: VoiceLeadingScore; onScoreChange(s: VoiceLeadingScore): void; random?: () => number; createPlayer?: () => ChordPlayer | null />` (defaults `Math.random`, `createPluckPlayer`).
- Layout, top to bottom, in `<section className="voice-leading" aria-label="Conducción de voces">`:
  - `.practice-prompt` with `<p className="practice-title">` (title), `<p className="practice-body">` (subtitle), `<p className="voice-strings">` (string-set line), `<p className="voice-reminder">` (reminder).
  - `<div className="voice-steps" role="group" aria-label="Acordes">`: one `<button>` per chord with `stepLabel(...)` (state `open`/`complete` before the check, `correct`/`incorrect` after; step 0 correct = `result.chords[0]` defined, step k = `result.changes[k - 1].correct`), `aria-current="step"` on the active one, `<span aria-hidden="true"> · </span>` between buttons.
  - `.practice-actions`: `Comprobar progresión` (disabled until every chord is complete, and after the check); `Repetir progresión` (after the check only); `Siguiente` (always); `Escuchar la mía` and `Escuchar la recomendada` (after the check, only when the player is not `null`).
  - `<p className="practice-score">Aciertos: X de Y</p>`.
  - `<Fretboard>` with `shapes` always passed (an empty array when none, so the board height does not jump), `ghosts`, highlights from `markingView` / `changeView`, and `onPositionClick` only before the check.
  - When a change is selected: `<p className="voice-legend">` with `boardLegend(...)`.
  - After the check: `<ol className="voice-results">` — first `<li>` with `firstChordLine` when chord 1 is invalid, then one `<li><button aria-pressed>` per change with `changeLine`.
  - `<fieldset className="practice-settings"><legend>Grupo de cuerdas</legend>` with the four `stringSetLabel` checkboxes, using `toggle` (never empty), applied to the next prompt.
- Behaviour:
  - Prompt from `generateVoiceLeadingPrompt(settings, fretCount, random)` in the `useState` initializer; marks `emptyMarks(chords.length)`; active step 0.
  - A click on the board calls `clickMark`, then the Task 6 auto-advance rule. A step click sets the active step (before the check) or, after the check, selects the change ending at that step (step 0 selects none and shows step 0).
  - Check: `judgeProgression(prompt, marks, fretCount)` stored in state; the first check of a prompt counts in the score (`onScoreChange`); then plays `chordFrequencies` of the owner's chords and, when `!result.correct`, an empty slot followed by the `recommendedChain` chords, in one `playChords` call. "Escuchar la mía" plays only the owner's chords; "Escuchar la recomendada" only the chain.
  - "Repetir progresión": `player.stop()`, clears marks, result and selection, active 0; the score is not counted again for this prompt. "Siguiente": `player.stop()`, new prompt with the current one as `previous`, everything reset including the counted flag.
  - Fret count change (track the shown count like `PracticePanel`): clear marks, result and selection; if the prompt is not `isVoiceLeadingPlayable` at the new count, generate a new one (counted flag reset); score untouched.
  - Player created on mount, `dispose()` on unmount (like `IntervalPractice`); every call tolerates `null`.

- [ ] **Step 1: Write the failing tests** (jsdom; `sequence([0, 0, 0.9, 0.4, ...])` gives the Task 3 prompt, C major `I–IV–V–I`, strings 3-2-1, first inversion; `mark(f1, f2, f3)` clicks `Cuerda 3 (G), traste f1`, `Cuerda 2 (B), traste f2`, `Cuerda 1 (E), traste f3`; a `fakePlayer()` records `playChords` arguments, `stop` and `dispose` calls; `Harness` keeps `settings` and `score` in `useState` and renders the panel):

```ts
it('shows the prompt, the string line and the reminder', () => {
  expect(text('.practice-title')).toBe('C – F – G – C');
  expect(text('.practice-body')).toBe('I–IV–V–I · típica de la música clásica · C mayor');
  expect(text('.voice-strings')).toBe('Cuerdas 3-2-1 · empieza en C en primera inversión');
  expect(text('.voice-reminder')).toBe('Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.');
});
it('marks a chord, ticks its step and moves to the next one', () => {
  mark(9, 8, 8);
  expect(stepTexts()).toEqual(['C ✓', 'F', 'G', 'C']);
  expect(activeStepText()).toBe('F');
  expect(container.querySelectorAll('.ghost-dot')).toHaveLength(3);
});
it('ignores clicks on strings outside the set', () => { /* click 'Cuerda 4 (D), traste 2'; no dot */ });
it('lets a step be clicked to fix it', () => { /* after marking two chords click step 'C ✓'; it becomes active and shows its dots */ });
it('draws marks without labels before the check', () => { /* every .note-dot text is empty */ });
it('enables Comprobar progresión only when every chord has three notes', () => { /* disabled until the 4th chord is complete */ });
it('reports every change and counts a right progression', () => {
  mark(9, 8, 8); mark(10, 10, 8); mark(7, 8, 7); mark(9, 8, 8);
  click('Comprobar progresión');
  expect(resultTexts()).toEqual([
    'C → F: correcto. E sube 1 traste, G sube 2, C se queda. Total: 3 trastes.',
    'F → G: correcto. F baja 3 trastes, A baja 2, C baja 1. Total: 6 trastes.',
    'G → C: correcto. D sube 2 trastes, G se queda, B sube 1. Total: 3 trastes.',
  ]);
  expect(stepTexts()).toEqual(['C ✓', 'F ✓', 'G ✓', 'C ✓']);
  expect(text('.practice-score')).toBe('Aciertos: 1 de 1');
  expect(player.calls).toEqual([[[9, 8, 8], [10, 10, 8], [7, 8, 7], [9, 8, 8]].map((m) => chordFrequencies(marksToPositions(m, 3)))]);
});
it('shows the closer voicing of a wrong change and plays both progressions', () => {
  mark(9, 8, 8); mark(10, 10, 8); mark(4, 3, 3); mark(5, 5, 3);
  click('Comprobar progresión');
  expect(resultTexts()[1]).toBe('F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).');
  expect(stepTexts()).toEqual(['C ✓', 'F ✓', 'G ✗', 'C ✓']);
  expect(player.calls[0]?.length).toBe(9); // 4 chords, the empty slot, 4 chords
  click(resultButton(1));
  expect(container.querySelectorAll('.note-dot.recommended')).toHaveLength(3);
  expect(text('.voice-legend')).toBe('Contorno discontinuo: tu F. Puntos llenos: tu G. Azul: la más cercana. Círculo rosa: notas que se quedan.');
});
it('names a wrong first chord and an invalid later chord', () => {
  mark(5, 5, 3); mark(10, 10, 8); mark(7, 8, 8); mark(9, 8, 8);
  click('Comprobar progresión');
  expect(resultTexts()).toEqual(['El primer acorde debía ser C en primera inversión.', expect.any(String), 'Tu tercer acorde no es G.', expect.any(String)]);
});
it('labels the dots after the check following the label mode', () => { /* rerender with labelMode 'degrees'; active chord dots show 3, 5, 1 */ });
it('counts only the first check of a prompt', () => { /* wrong check, Repetir progresión, right check: 'Aciertos: 0 de 1' */ });
it('Repetir progresión clears the marks and stops the sound; Siguiente changes the prompt and stops the sound', () => { /* stop called; marks gone; title changes on Siguiente */ });
it('replays each progression with its button', () => { /* Escuchar la mía -> owner only; Escuchar la recomendada -> chain only */ });
it('hides the listen buttons and still works without audio', () => { /* createPlayer () => null; full check flow does not throw; no 'Escuchar la mía' */ });
it('disposes the player when it unmounts', () => { unmount(); expect(player.disposeCalls).toBe(1); });
it('clears the marks and the check when the fret count changes, keeping the score', () => {
  /* fretCount 24: mark, check (score 0 de 1 or 1 de 1); rerender fretCount 12: no .note-dot, no .voice-results, score unchanged */
});
it('replaces a prompt that no longer fits when the board shrinks to 12 frets', () => {
  /* choose a random sequence whose prompt is playable on 24 but not 12 (found in Task 2's test); rerender with 12: title changes */
});
it('keeps the string-set group non-empty and applies it to the next prompt', () => { /* uncheck three sets, the last stays checked; Siguiente uses it */ });
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/ui/VoiceLeadingPanel.test.tsx`: FAIL.
- [ ] **Step 3: Implement** the component, the `toggle` export and the styles (steps styled like `.practice-actions button`; `.is-active` border `--accent`, `.is-correct` `--dot`, `.is-incorrect` `--mark`; `.voice-reminder` and `.voice-legend` in `--muted`).
- [ ] **Step 4: Run to verify pass** — `npx vitest run src/ui && npx tsc --noEmit`: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/ui/VoiceLeadingPanel.tsx src/ui/VoiceLeadingPanel.test.tsx src/ui/PracticePanel.tsx src/app/styles.css
git commit -m "feat: add the voice-leading practice panel"
```

---

### Task 9: Wire the tab, guard the copy, document

**Files:**
- Modify: `src/app/App.tsx` (`Tab` gains `'voices'`; an eighth tab button `Conducción de voces` after `Intervalos`; `voiceSettings` / `voiceScore` state with `DEFAULT_VOICE_LEADING_SETTINGS` / `EMPTY_VOICE_LEADING_SCORE`; `LabelModeControl` also shown for `'voices'`; render `<VoiceLeadingPanel ...>`)
- Test (update/add): `src/app/App.test.tsx` (the tab-list test gets the eighth tab), `src/app/spanish.test.tsx` (new `describe` and new `SPANISH` entries)
- Docs: `docs/superpowers/STATUS.md` (section 3 row 13, section 4 entry, counts, section 7 index), `CHANGELOG.md` ("Unreleased"), `README.md` and `docs/MAINTENANCE.md` wherever the tabs are listed (grep `Intervalos`), the spec's status line (`approved by the owner on 2026-11-10`), this plan's Progress log

**Interfaces:**
- Consumes: `VoiceLeadingPanel`, `VoiceLeadingScore`, `EMPTY_VOICE_LEADING_SCORE` (Task 8); `VoiceLeadingSettings`, `DEFAULT_VOICE_LEADING_SETTINGS` (Task 2).

- [ ] **Step 1: Write the failing tests**

`App.test.tsx`:
```ts
it('adds Conducción de voces as the eighth tab', () => {
  expect(getAllByRole('tab').map((t) => t.textContent)).toEqual([
    'Notas y escalas', 'Detector de acordes', 'Explorador de tonalidad', 'Práctica', 'Tríadas', 'Constructor de acordes', 'Intervalos', 'Conducción de voces',
  ]);
});
it('shows the label and fret controls in Conducción de voces', () => { /* getByLabelText('Etiquetas') and 'Trastes' exist */ });
it('keeps the voice-leading score and string sets when leaving and returning to the tab', () => {
  /* uncheck 'Cuerdas 6-5-4', go to 'Notas y escalas' and back: still unchecked */
});
```

`spanish.test.tsx`: `describe('the voice-leading tab is in Spanish')` — render `<VoiceLeadingPanel>` with `settings={{ stringSets: [3] }}`, `random={seeded(11)}`, a no-op `onScoreChange`, `createPlayer={() => null}`; for 25 prompts: `expectNoEnglish` before marking; for each step click the step button then `Cuerda 3 (G), al aire`, `Cuerda 2 (B), al aire`, `Cuerda 1 (E), al aire`; click `Comprobar progresión`, `expectNoEnglish`; click every result button and `expectNoEnglish`; click `Siguiente`. Add one App-level pass through the tab with `Etiquetas` set to each of `names`, `degrees`, `intervals`. Add to `SPANISH`: `'Conducción de voces'`, `'Comprobar progresión'`, `'Repetir progresión'`, `'Escuchar la mía'`, `'Escuchar la recomendada'`, the reminder, `'C → F: correcto. E sube 1 traste, G sube 2, C se queda. Total: 3 trastes.'`, `'F → G: tu G movía 18 trastes en total; la más cercana mueve 6 (G en segunda inversión).'`, `'Tu tercer acorde no es G.'`, `'El primer acorde debía ser C en primera inversión.'`, the full legend, `'i–VII–VI–V · la cadencia andaluza (V mayor) · A menor'`, `'ii–V–I · típica del jazz (aquí en tríadas) · C mayor'`, `'I–IV–I–V · típica del rock y el folk · C mayor'`.

- [ ] **Step 2: Run to verify failure** — `npx vitest run src/app`: FAIL (no eighth tab).
- [ ] **Step 3: Implement** the `App.tsx` changes and the docs updates.
- [ ] **Step 4: Run the full suite** — `npx vitest run && npx tsc --noEmit && npm run build`: all green; record the new file and test counts in STATUS and the Progress log.
- [ ] **Step 5: Manual check (owner)** — `npm run dev`, open "Conducción de voces": mark a progression, check it, listen (the plucked sound, the pause, the recommended progression), try "Escuchar la mía" / "Escuchar la recomendada", "Repetir progresión", "Siguiente", 24 frets. Agents cannot hear audio; record the owner's result as a new STATUS section 8.A item.
- [ ] **Step 6: Commit**

```bash
git add src docs CHANGELOG.md README.md
git commit -m "feat: add the Conducción de voces tab and document it"
```

---

## Progress log

- 2026-11-10: plan written; not started.
- 2026-11-10: Tasks 1-9 implemented on `feat/voice-leading`; Task 9 wired the eighth tab and extended the Spanish guard. Full suite: 43 test files, 1067 tests; `tsc` and `npm run build` clean. Owner sound check (STATUS section 8.A item 13) pending.
