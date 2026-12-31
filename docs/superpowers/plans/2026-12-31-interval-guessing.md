# Interval Guessing ("Adivinar") Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an "Adivinar" mode to "Intervalos": hear an interval, choose its name, get it checked and see it on the fretboard.

**Architecture:** The rules live in the pure `src/core/intervalPractice.ts`. `src/ui/IntervalPractice.tsx` stays as the "Escuchar" mode. A new `IntervalGuessing.tsx` holds the new mode, and a small `IntervalTab.tsx` switches between them. `App` keeps the mode, set, score and streak.

**Spec:** `docs/superpowers/specs/2026-12-31-interval-guessing-design.md` (approved by the owner on 2026-12-31)

## Global Constraints

- Test first, one conventional commit per task, no AI attribution.
- UI copy in neutral Spanish with tú; code, comments, test titles and commits in English.
- The existing tests of `IntervalPractice` pass without edits, except for adding `playPairs` to their fake player.
- No new dependencies and no change to the content security policy.
- While fixing, run only the affected test files; run the full suite, type check and build once at the end of Task 5.

## Review Focus

1. **The answer leaks before answering.** The fretboard, arrival note, semitone count and result classes must be absent from the DOM, `aria-label`s included.
2. **One round scores twice.** Options lock after the first click.
3. **A set or mode change scores an unanswered round, or keeps a prompt outside the new set.**
4. **The comparison sound survives** "Siguiente", "Repetir", a mode change or leaving the tab.
5. **The tritone is named two ways.** It must be `#4` / `aug4` everywhere here; `intervalName(6)` returns `dis5`, so use `intervalFromDegree('#4')`.

---

### Task 1: Core rules

**Files:** `src/core/intervalPractice.ts` and its test.

**Produces:**

```ts
export type IntervalSetId = 'thirds' | 'basic' | 'all';
export const INTERVAL_SETS: Readonly<Record<IntervalSetId, readonly number[]>> = {
  thirds: [3, 4, 7],
  basic: [1, 2, 3, 4, 5, 7, 12],
  all: INTERVAL_SEMITONES,
};
/** Degree of each interval over its start note, keyed by semitones; 12 is the octave, '1'. */
export function intervalDegree(semitones: number): string;
/** 'm2' ... 'aug4' ... 'J8'. */
export function intervalShortName(semitones: number): string;
/** The arrival note on the letter of its interval: ('A', 4) is 'C#', ('Db', 1) is 'Ebb'. */
export function arrivalNoteName(startName: string, semitones: number): string;
/** Start and arrival positions, close together within the first 12 frets. */
export function intervalPlacement(prompt: IntervalPrompt): readonly [FretPosition, FretPosition];
export function generateIntervalPrompt(
  random: () => number, previous?: IntervalPrompt, semitones?: readonly number[],
): IntervalPrompt;
```

- [ ] Failing tests:
  - Each set only yields its own intervals over a sweep of random values, including the constants 0 and 0.999999.
  - The previous prompt is never repeated; a previous prompt outside the set is accepted; an empty list throws.
  - Without the third argument, results equal today's for the same random values.
  - Short names for 1 to 12: `m2 M2 m3 M3 J4 aug4 J5 m6 M6 m7 M7 J8`.
  - Spelling: A+4 `C#`, Db+1 `Ebb`, F#+11 `E#`, C+6 `F#`, E+12 `E`. A sweep of the 144 prompts checks letter and pitch.
  - Placement sweep of the 144 prompts: `noteAt` gives both pitches; start on frets 1 to 9, arrival on 1 to 12, at most 4 frets apart, arrival on the same string or one of the next two.
- [ ] Implement. `arrivalNoteName` uses `spellOnLetter(startName, steps, pitch, 2)`. The octave has degree `'1'` but short name `J8`.
- [ ] Commit `feat: add interval sets, spelling and placement to the interval core`.

### Task 2: Sequence of pairs in the player

**Files:** `src/ui/audioPlayer.ts` and its test; the fake player in `src/ui/IntervalPractice.test.tsx`.

**Produces:** `playPairs(pairs: readonly (readonly [number, number])[]): void` on `NotePlayer`, and `PAIR_PAUSE_SECONDS = 0.6`.

- [ ] Failing tests: two pairs start four oscillators at the expected times, with the pause between pairs; a later `playPair`, `stop` or `dispose` stops all four; it resumes a suspended context; after `dispose` it does nothing.
- [ ] Implement, with `playPair(a, b)` calling `playPairs([[a, b]])` so there is one scheduling path. The existing player tests pass unchanged.
- [ ] Commit `feat: play a sequence of interval pairs`.

### Task 3: The "Adivinar" component

**Files:** create `src/ui/IntervalGuessing.tsx` and its test; `src/ui/intervalText.ts` and its test; `src/app/styles.css`.

**Props:** `labelMode`, `set` / `onSetChange`, `score` / `onScoreChange`, `streak` / `onStreakChange`, `modeSwitch?: ReactNode`, `random?`, `createPlayer?`. The score uses the `RecognitionScore` shape.

**Produces in `intervalText.ts`:** `INTERVAL_SET_LABELS`, `semitoneCount(n)` (`1 semitono`, `4 semitonos`) and `guessFeedback(startName, arrivalName, semitones, chosen)`.

- [ ] Failing tests:
  - Before answering: the title is `¿Qué intervalo es?`; there is no fretboard, "Siguiente" or result class, and the arrival note and semitone count are not in the text.
  - The pair plays once on entry; "Repetir" and Space replay it.
  - The options match the set, in order, with full and short names.
  - Right answer: `is-right`, `¡Correcto! De ...`, score 1 of 1, streak +1, no extra sound.
  - Wrong answer: `is-wrong` and `is-right`, the full `Incorrecto. Elegiste ...` text, score 0 of 1, streak 0, and `playPairs` called with the chosen pair and then the right one.
  - A second click after answering changes nothing.
  - The fretboard shows exactly two dots, with the right labels in the three label modes, including `aug4` and `J8`.
  - "Siguiente" and → work only after answering, and start a clean round that plays.
  - Changing the set starts a round inside it, plays it and does not score.
  - Unmounting disposes the player.
- [ ] Implement with `PracticeHeader`, `Pill`, `Button`, `FeedbackBanner`, `Fretboard` (12 frets) and `usePracticeKeys`. Options go in a grid, `repeat(auto-fill, minmax(150px, 1fr))`.
- [ ] Commit `feat: add the interval guessing mode`.

### Task 4: Mode switch and wiring

**Files:** create `src/ui/IntervalTab.tsx` and its test; `src/ui/IntervalPractice.tsx`; `src/app/App.tsx`; `src/app/Sidebar.tsx`; the tests of `App`, `Sidebar` and the Spanish guard.

**Produces:**
- `type IntervalMode = 'listen' | 'guess'`.
- Two optional props on `IntervalPractice`: `modeSwitch` (drawn under the header) and `onAudioChecked(available)` (called on mount).
- `usesLabels(tab, intervalMode = 'listen')`: true for "Intervalos" only in `'guess'`. `usesFrets` does not change.

- [ ] Failing tests:
  - "Escuchar" is selected at first and shows today's screen.
  - Choosing "Adivinar" shows the question; going back restores the timer controls with their settings.
  - With no audio, "Adivinar" is disabled, a note explains why, and "Escuchar" works.
  - "Etiquetas" shows in the sidebar only in "Adivinar"; "Trastes" stays hidden.
  - Mode, set, score and streak survive a tab change.
  - The Spanish guard covers "Adivinar" before answering, after a right and a wrong answer, and with each set.
- [ ] Implement the wiring, with the state in `App`.
- [ ] Commit `feat: switch between listening and guessing in Intervalos`.

### Task 5: Verify, review and document

- [ ] `npm test`, `npm run typecheck`, `npm run build`.
- [ ] Real browser at 1280x800 and 900x600: before and after answering, the twelve options, keyboard only, visible focus, no sideways scroll.
- [ ] A fresh agent reviews the whole diff (rule in `CLAUDE.md`); fix what it finds.
- [ ] Update `CHANGELOG.md` (Unreleased), `README.md` if it describes the tab, `STATUS.md` (section 4, test totals, owner's sound check), the test count in `docs/MAINTENANCE.md`, and this log.
- [ ] Commit `docs: record the interval guessing mode`, push, and open a pull request. Merging needs the owner's approval.

**Owner checklist:** the pair is easy to hear; after a miss, the pause makes clear which interval is yours and which is right; the texts read well; the two dots are comfortable on the guitar.

---

## Progress log

- 2026-12-31: spec approved by the owner; plan written.
