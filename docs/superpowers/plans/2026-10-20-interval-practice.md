# Interval Practice and Prompt Highlighting Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an "Intervalos" tab that shows a random ascending interval and plays it with synthesized sound, and make the Práctica prompt clearer (no open-string note, highlighted note and chord quality).

**Architecture:** Pure random-prompt and frequency logic in `src/core`; a small Web Audio player behind an interface in `src/ui` so the tab component is testable with a fake player; the tab is a seventh, state-local tab wired in `App.tsx`. The Práctica change splits the prompt text into parts so the panel can wrap the note and the quality in `<span>`s while `textContent` stays the plain sentence.

**Tech Stack:** Vite, React 19, TypeScript, Vitest (node by default; component tests opt into jsdom with `// @vitest-environment jsdom`), Web Audio API (no new dependencies).

**Spec:** [docs/superpowers/specs/2026-10-20-interval-practice-design.md](../specs/2026-10-20-interval-practice-design.md)

## Global Constraints

- Strict TDD: every task writes the failing test first, sees it fail, then implements.
- Code, comments, identifiers, test titles, docs and commit messages in English; UI copy in neutral Spanish with "tú", never voseo.
- Conventional commits. **No `Co-Authored-By` or AI attribution lines** (owner rule in the global CLAUDE.md; it overrides any harness default).
- No new runtime or dev dependencies; no audio files; sound is generated with Web Audio.
- `src/core` stays free of React/DOM. Component tests start with `// @vitest-environment jsdom`.
- New UI copy must pass the no-English guard in `src/app/spanish.test.tsx` (avoid whole English words such as "next", "show", "mode", "note(s)", "root", "open", "the", "and", "of", "for").
- The Tauri CSP (`default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'`) is not edited: oscillators need no media loading. `src/app/desktop.test.ts` asserts that exact string.
- Existing class names `.practice-title` and `.practice-body` stay (tests read them).
- Branch: work on `feat/interval-practice`, created from the current `feat/desktop-app` (builder's call: the desktop branch is not yet merged to `main`).

## Review Focus

1. No `AudioContext` available (jsdom, old WebView): the tab still renders the prompt and the buttons do nothing harmful (Task 3, Task 4).
2. Pressing Repetir or Siguiente while a pair is sounding: the old oscillators are stopped, never two pairs at once (Task 3, Task 4).
3. Leaving the tab (or React remounting it) while sound plays: audio is cancelled and the context closed, no error (Task 3, Task 4).
4. The same start note and interval never appear twice in a row (Task 2, Task 4).
5. The arrival note never goes above D#5, and the octave lands exactly 12 semitones above the start (Task 2).
6. Browser blocks autoplay (context `suspended`): `resume()` is attempted and a rejection is swallowed (Task 3).

---

### Task 1: Práctica prompt highlighting

**Files:**
- Modify: `src/ui/practiceText.ts:33-43`, `src/ui/PracticePanel.tsx:139-142`, `src/app/styles.css` (`:root` and after `.practice-body`)
- Test (update): `src/ui/practiceText.test.ts:38-39`, `src/ui/PracticePanel.test.tsx:42,79,152,154,348,410`, `src/app/App.test.tsx:193`, `src/app/spanish.test.tsx:188,297`

**Interfaces:**
- Produces in `practiceText.ts`:
  - `promptTitleParts(prompt: PracticePrompt): { head: string; note: string }` where `head` is `Cuerda 5, nota ` and `note` is `D`.
  - `promptBodyParts(prompt: PracticePrompt, bass: ChordTone): { head: string; quality: string; tail: string }` where for a first-inversion major chord `head` is `Acorde `, `quality` is `mayor`, `tail` is `, primera inversión (la 3.ª mayor en el bajo)`.
  - `promptTitle` and `promptBody` keep their signatures and return the parts joined.

- [ ] **Step 1: Create the branch**

Run: `git switch -c feat/interval-practice` (from `feat/desktop-app`). Expected: on the new branch, tree clean.

- [ ] **Step 2: Write the failing tests**

In `practiceText.test.ts`, change the two title expectations to `'Cuerda 5, nota D'` and `'Cuerda 2, nota D'`, and add:

```ts
it('splits the title into a head and the requested note', () => {
  expect(promptTitleParts(buildPrompt(1, 5, 'maj', 'root'))).toEqual({ head: 'Cuerda 5, nota ', note: 'D' });
});
it('splits the body so the chord quality can be highlighted', () => {
  const prompt = buildPrompt(1, 5, 'maj', 'first');
  const parts = promptBodyParts(prompt, answerFor(prompt).bass);
  expect(parts).toEqual({ head: 'Acorde ', quality: 'mayor', tail: ', primera inversión (la 3.ª mayor en el bajo)' });
  expect(parts.head + parts.quality + parts.tail).toBe(promptBody(prompt, answerFor(prompt).bass));
});
it('highlights a multi-word quality as one piece', () => {
  const prompt = buildPrompt(1, 5, 'majb5', 'root');
  expect(promptBodyParts(prompt, answerFor(prompt).bass).quality).toBe('mayor con 5.ª bemol');
});
```

Update the listed `Cuerda N (X), nota Y` assertions in the other test files to `Cuerda N, nota Y` (including the `SPANISH` array entry at `spanish.test.tsx:297`). In `PracticePanel.test.tsx` add:

```ts
it('wraps the requested note and the chord quality in highlight spans', () => {
  const { container } = render(<PracticePanel labelMode="note" fretCount={12} random={sequence([...])} />);
  expect(container.querySelector('.practice-title .hl-note')?.textContent).toBe('D');
  expect(container.querySelector('.practice-body .hl-quality')?.textContent).toBe('mayor');
  expect(text(container, '.practice-title')).toBe('Cuerda 5, nota D');
});
```
(use the same `random` sequence the file's existing "Cuerda 5 (A), nota D" test uses at line 42).

- [ ] **Step 3: Run to verify failure**

Run: `npx vitest run src/ui/practiceText.test.ts src/ui/PracticePanel.test.tsx src/app/App.test.tsx src/app/spanish.test.tsx`
Expected: FAIL (old title text, missing exports, missing spans).

- [ ] **Step 4: Implement**

In `practiceText.ts` add the two `*Parts` functions and redefine `promptTitle`/`promptBody` on top of them (update the doc comments: the title no longer carries the open string). In `PracticePanel.tsx` render `{head}<span className="hl-note">{note}</span>` and `{head}<span className="hl-quality">{quality}</span>{tail}` inside the existing `<p>`s. In `styles.css` add to `:root` `--hl-note: var(--gold); --hl-quality: var(--accent);` and the rules `.hl-note { color: var(--hl-note); }` and `.hl-quality { color: var(--hl-quality); font-weight: 700; }`.

- [ ] **Step 5: Run to verify pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: all green (894 existing tests plus the new ones).

- [ ] **Step 6: Commit**

```bash
git add src docs
git commit -m "feat: highlight the requested note and chord quality in the practice prompt"
```

---

### Task 2: Interval prompt core (pure)

**Files:**
- Create: `src/core/intervalPractice.ts`
- Test: `src/core/intervalPractice.test.ts`

**Interfaces:**
- Consumes: `pitchClassOf`, `PitchClass` from `./notes`.
- Produces:
  - `INTERVAL_SEMITONES: readonly number[]` = `[1, 2, ..., 12]`.
  - `START_MIDI_MIN = 52` (E3), `START_MIDI_MAX = 63` (D#4).
  - `interface IntervalPrompt { startMidi: number; semitones: number }`.
  - `midiToFrequency(midi: number): number` (equal temperament, A4 = MIDI 69 = 440 Hz).
  - `arrivalMidi(prompt: IntervalPrompt): number`.
  - `startPitchClass(prompt: IntervalPrompt): PitchClass`.
  - `generateIntervalPrompt(random: () => number, previous?: IntervalPrompt): IntervalPrompt`. Builds the 144 combinations (start-major, then semitones), removes `previous` if given, and picks one with a single `random()` call: `index = min(len - 1, floor(random() * len))`.

- [ ] **Step 1: Write the failing tests**

```ts
it('maps MIDI numbers to equal-tempered frequencies', () => {
  expect(midiToFrequency(69)).toBe(440);
  expect(midiToFrequency(81)).toBeCloseTo(880, 6);
  expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);
});
it('picks the first and last combination at the ends of the random range', () => {
  expect(generateIntervalPrompt(() => 0)).toEqual({ startMidi: 52, semitones: 1 });
  expect(generateIntervalPrompt(() => 0.999999)).toEqual({ startMidi: 63, semitones: 12 });
});
it('can reach all 144 combinations', () => {
  const seen = new Set<string>();
  for (let i = 0; i < 144; i++) { const p = generateIntervalPrompt(() => (i + 0.5) / 144); seen.add(`${p.startMidi}:${p.semitones}`); }
  expect(seen.size).toBe(144);
});
it('keeps every arrival note at or below D#5 and every start in E3..D#4', () => {
  for (let i = 0; i < 1000; i++) {
    const p = generateIntervalPrompt(() => i / 1000);
    expect(p.startMidi).toBeGreaterThanOrEqual(52); expect(p.startMidi).toBeLessThanOrEqual(63);
    expect(arrivalMidi(p)).toBeLessThanOrEqual(75);
  }
});
it('lands an octave exactly 12 semitones above the start', () => {
  expect(arrivalMidi({ startMidi: 60, semitones: 12 })).toBe(72);
});
it('never repeats the previous prompt', () => {
  const previous = { startMidi: 52, semitones: 1 };
  for (let i = 0; i < 143; i++) {
    expect(generateIntervalPrompt(() => (i + 0.5) / 143, previous)).not.toEqual(previous);
  }
});
it('reports the start pitch class', () => {
  expect(startPitchClass({ startMidi: 52, semitones: 3 })).toBe(4);
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/intervalPractice.test.ts` — Expected: FAIL (module missing).

- [ ] **Step 3: Implement** the exports above in `src/core/intervalPractice.ts` (pure, no React/DOM).

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/core/intervalPractice.test.ts && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/core/intervalPractice.ts src/core/intervalPractice.test.ts
git commit -m "feat: add the random interval prompt and note frequency logic"
```

---

### Task 3: Web Audio note player

**Files:**
- Create: `src/ui/audioPlayer.ts`
- Test: `src/ui/audioPlayer.test.ts` (node environment, with a hand-written fake context)

**Interfaces:**
- Produces:
  - `interface NotePlayer { playPair(firstHz: number, secondHz: number): void; stop(): void; dispose(): void }`.
  - `NOTE_SECONDS = 0.8`, `GAP_SECONDS = 0.15`.
  - `createWebAudioPlayer(createContext?: () => AudioContext): NotePlayer | null`. The default factory returns `new AudioContext()` or throws when `AudioContext` is undefined; the function catches and returns `null` in that case.
- Behavior of the player:
  - `playPair` first calls `stop()`, then, with `t0 = context.currentTime + 0.05`, schedules two `triangle` oscillators: the first at `t0` for `NOTE_SECONDS`, the second at `t0 + NOTE_SECONDS + GAP_SECONDS` for `NOTE_SECONDS`. Each oscillator goes through its own gain node with a short attack (about 20 ms ramp up from 0) and a decay to near zero at its end, so there are no clicks.
  - If `context.state === 'suspended'`, call `context.resume()` and swallow a rejection.
  - `stop()` stops and disconnects every active oscillator and forgets them.
  - `dispose()` calls `stop()` then `context.close()`, swallowing a rejection; calling it twice is safe.

- [ ] **Step 1: Write the failing tests** with a fake context that records created oscillators (`frequency.value`, `type`, `start`/`stop` arguments, `disconnect` calls), gain automation calls, `resume` and `close` calls, and takes `state` and `currentTime` as settings:

```ts
it('returns null when no AudioContext exists', () => {
  expect(createWebAudioPlayer(() => { throw new Error('no audio'); })).toBeNull();
});
it('schedules two triangle oscillators one after the other', () => {
  // fake.currentTime = 10
  player.playPair(220, 440);
  expect(osc.map((o) => [o.type, o.frequency.value])).toEqual([['triangle', 220], ['triangle', 440]]);
  expect(osc[0].startedAt).toBeCloseTo(10.05, 6);
  expect(osc[1].startedAt).toBeCloseTo(10.05 + NOTE_SECONDS + GAP_SECONDS, 6);
  expect(osc[1].stoppedAt).toBeCloseTo(10.05 + 2 * NOTE_SECONDS + GAP_SECONDS, 6);
});
it('cuts the previous pair when a new one starts', () => {
  player.playPair(220, 440); player.playPair(330, 660);
  expect(firstPair.every((o) => o.stopCalls >= 1 && o.disconnected)).toBe(true);
});
it('stop() silences active oscillators', () => { /* playPair then stop: all stopped and disconnected */ });
it('resumes a suspended context and survives a rejected resume', async () => {
  // fake.state = 'suspended', resume returns Promise.reject(new Error('blocked'))
  expect(() => player.playPair(220, 440)).not.toThrow();
  expect(fake.resumeCalls).toBe(1);
  await Promise.resolve(); // no unhandled rejection
});
it('dispose closes the context once and tolerates a second call and a rejected close', () => { /* ... */ });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/audioPlayer.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** `src/ui/audioPlayer.ts` as described (Web Audio calls: `createOscillator`, `createGain`, `gain.setValueAtTime`, `linearRampToValueAtTime`, `exponentialRampToValueAtTime` to 0.001, `connect(context.destination)`).

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui/audioPlayer.test.ts && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/audioPlayer.ts src/ui/audioPlayer.test.ts
git commit -m "feat: add a Web Audio player for two-note intervals"
```

---

### Task 4: Intervalos tab component

**Files:**
- Create: `src/ui/intervalText.ts`, `src/ui/IntervalPractice.tsx`
- Modify: `src/app/styles.css` (add `.interval-practice`, `.interval-start`, `.interval-name` rules in the style of `.practice` / `.practice-prompt` / `.practice-title`)
- Test: `src/ui/intervalText.test.ts`, `src/ui/IntervalPractice.test.tsx`

**Interfaces:**
- Consumes: `generateIntervalPrompt`, `arrivalMidi`, `startPitchClass`, `midiToFrequency`, `IntervalPrompt` (Task 2); `NotePlayer`, `createWebAudioPlayer` (Task 3); `preferredNoteName` from `src/core/notes`.
- Produces:
  - `INTERVAL_NAMES: Readonly<Record<number, string>>` in `intervalText.ts`: 1 `segunda menor`, 2 `segunda mayor`, 3 `tercera menor`, 4 `tercera mayor`, 5 `cuarta justa`, 6 `cuarta aumentada`, 7 `quinta justa`, 8 `sexta menor`, 9 `sexta mayor`, 10 `séptima menor`, 11 `séptima mayor`, 12 `octava justa`.
  - `<IntervalPractice random?: () => number; createPlayer?: () => NotePlayer | null />` defaulting to `Math.random` and `createWebAudioPlayer`.
- Rendering: `<section className="interval-practice" aria-label="Práctica de intervalos">` with `<p className="interval-start">Nota de partida: {note}</p>` (note from `preferredNoteName`), `<p className="interval-name">{capitalized interval name}</p>`, and two buttons `Repetir` and `Siguiente`.
- Behavior: the first prompt is generated in the `useState` initializer. An effect creates the player on mount, plays the current pair, and on cleanup calls `player.dispose()`. `Repetir` plays the same pair. `Siguiente` generates a new prompt with the current one as `previous`, sets it and plays it. All calls tolerate a `null` player.

- [ ] **Step 1: Write the failing tests**

`intervalText.test.ts`: all 12 keys 1..12 exist, are non-empty and unique.

`IntervalPractice.test.tsx` (jsdom docblock; a `fakePlayer()` that records `playPair` arguments and `dispose` calls; `random` injected so `() => 0` gives `{ startMidi: 52, semitones: 1 }`):

```ts
it('shows the start note and the interval name', () => {
  // random () => 0
  expect(text(container, '.interval-start')).toBe('Nota de partida: E');
  expect(text(container, '.interval-name')).toBe('Segunda menor');
});
it('plays the start and arrival notes on entering', () => {
  expect(player.pairs).toEqual([[midiToFrequency(52), midiToFrequency(53)]]);
});
it('Repetir plays the same pair again without changing the prompt', () => { /* click; pairs has 2 equal entries; text unchanged */ });
it('Siguiente shows a different prompt and plays it', () => {
  // random () => 0 always; after click the prompt is { 52, 2 } (previous removed): 'Segunda mayor'
});
it('never shows the same prompt twice in a row over many clicks', () => { /* click 50 times with a rotating sequence; consecutive texts differ as a pair */ });
it('disposes the player when the tab unmounts', () => { unmount(); expect(player.disposeCalls).toBe(1); });
it('still renders and responds when there is no audio', () => {
  // createPlayer: () => null
  expect(() => { fireEvent.click(getByText('Repetir')); fireEvent.click(getByText('Siguiente')); }).not.toThrow();
});
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/intervalText.test.ts src/ui/IntervalPractice.test.tsx` — Expected: FAIL.

- [ ] **Step 3: Implement** the component, text map and styles as specified (buttons styled like `.practice-actions button`; reuse that class on the button row's container, or copy its rules).

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run src/ui && npx tsc --noEmit` — Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui src/app/styles.css
git commit -m "feat: add the interval practice component"
```

---

### Task 5: Wire the tab, guard copy, docs

**Files:**
- Modify: `src/app/App.tsx:24` (add `'intervals'` to `Tab`), `:69-118` (add a seventh button `Intervalos` after `Constructor de acordes`), `:120-135` (render the `.controls` div only when `tab !== 'intervals'`; builder's call: the fret and label controls mean nothing without a fretboard), `:137-173` (add `{tab === 'intervals' && <IntervalPractice />}`)
- Test (update/add): `src/app/App.test.tsx` (the sixth-tab test at lines 288-298 becomes a seven-tab test), `src/app/spanish.test.tsx` (new `describe`)
- Docs: `docs/superpowers/STATUS.md` (branch table row, section 4 "Intervalos" entry, test counts), `CHANGELOG.md` (an "Unreleased" entry), `README.md` / `docs/MAINTENANCE.md` wherever the six tabs are listed (grep `Constructor de acordes`), and this plan's Progress log

**Interfaces:**
- Consumes: `IntervalPractice` (Task 4).

- [ ] **Step 1: Write the failing tests**

```ts
it('adds Intervalos as the seventh tab', () => {
  const { getAllByRole } = render(<App />);
  expect(getAllByRole('tab').map((t) => t.textContent)).toEqual([
    'Notas y escalas', 'Detector de acordes', 'Explorador de tonalidad', 'Práctica', 'Tríadas', 'Constructor de acordes', 'Intervalos',
  ]);
});
it('shows the interval prompt and buttons in Intervalos, without the fretboard controls', () => {
  // click tab 'Intervalos'
  expect(getByText('Repetir')).toBeTruthy();
  expect(getByText('Siguiente')).toBeTruthy();
  expect(container.querySelector('.controls')).toBeNull();
  expect(container.querySelector('svg')).toBeNull(); // no fretboard
});
it('resets the interval prompt state when leaving the tab', () => { /* leave and return: component remounts and shows a prompt */ });
```

In `spanish.test.tsx` add a `describe('Intervalos')` that clicks the tab and calls `expectNoEnglish` after each of 30 presses of `Siguiente`, using an LCG like the Práctica sweep. (jsdom has no `AudioContext`, so the player is `null` here, which also covers Review Focus 1 end to end.)

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app` — Expected: FAIL (no seventh tab).

- [ ] **Step 3: Implement** the `App.tsx` changes and the docs updates.

- [ ] **Step 4: Run the full suite**

Run: `npx vitest run && npx tsc --noEmit && npm run build` — Expected: all green; record the new test-file and test counts in STATUS.

- [ ] **Step 5: Manual check (owner)**

Run `npm run dev`, open the Intervalos tab, and listen: the pair is audible, Repetir repeats, Siguiente changes, leaving the tab silences it. Agents cannot hear audio; also confirm in the desktop build (`npm run desktop:dev`) that sound plays under the existing CSP, and record the result in the Progress log.

- [ ] **Step 6: Commit**

```bash
git add src docs CHANGELOG.md README.md
git commit -m "feat: add the Intervalos tab and document it"
```

---

## Progress log

- 2026-10-20: Tasks 1-5 implemented on `feat/interval-practice` (35 test files, 927 tests; `tsc` and build clean).
- Owner check pending (STATUS A.12): listen to the Intervalos tab in the browser and in the desktop window.
