# Triad Recognition Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "Reconocer tríadas" tab where the app presents a triad (seen, heard, or both) and the owner names its quality and inversion.

**Architecture:** A small pure core module (`src/core/triadRecognition.ts`) checks guesses, keeps the session score and builds the sound sequence. A new panel (`src/ui/TriadRecognition.tsx`) reuses `generatePrompt` / `triadVoicing` from `src/core/practice.ts`, the Spanish names from `src/ui/practiceText.ts` and the plucked player from `src/ui/pluckPlayer.ts`. `src/app/App.tsx` gets a ninth tab.

**Tech Stack:** Vite + React + TypeScript + Vitest (jsdom tests opt in with a docblock, as in the existing `*.test.tsx`).

**Spec:** `docs/superpowers/specs/2026-11-13-triad-recognition-design.md`

## Global Constraints

- UI copy in neutral Spanish with tú (never voseo); code, identifiers, comments, test titles and commits in English.
- Strict TDD: failing test first, then code.
- Conventional commits, no AI attribution lines.
- Do not change `src/ui/PracticePanel.tsx` or the behaviour of `src/core/practice.ts`.
- Only adjacent string sets from `TRIAD_STRING_SETS`; the inversion pool is always all of `PRACTICE_INVERSIONS`.
- Verification commands: `npm test`, `npx tsc --noEmit`, `npm run build`.

## Review Focus

1. **Root dot gives the inversion away**: while answering, every dot must have `role: 'other'` and `label: ''`; a coloured root would reveal the inversion. Pinned in Task 2.
2. **"Escuchar" leaks the shape**: in that mode the fretboard has no highlights before "Comprobar". Pinned in Task 2.
3. **Unchecking the last quality filter**: `generatePrompt` throws with an empty pool; the last enabled quality checkbox and the last string-set checkbox must be disabled. Pinned in Task 2.
4. **No Web Audio (jsdom, old WebView)**: `createPlayer()` returns `null`; the modes with sound are disabled with a note and "Ver" is selected. Pinned in Task 2.
5. **Double "Comprobar" or answering after checking**: the score counts one attempt per round; the answer buttons lock after checking. Pinned in Task 2.

---

### Task 1: Recognition core

**Files:**
- Create: `src/core/triadRecognition.ts`
- Test: `src/core/triadRecognition.test.ts`

**Interfaces:**
- Consumes: `PracticePrompt`, `PracticeQuality`, `PracticeInversion` from `./practice`; `FretPosition` from `./fretboard`; `chordFrequencies(positions): number[]` from `./voiceLeading`.
- Produces:
  - `interface RecognitionGuess { readonly quality: PracticeQuality; readonly inversion: PracticeInversion }`
  - `interface GuessCheck { readonly qualityCorrect: boolean; readonly inversionCorrect: boolean; readonly correct: boolean }`
  - `function checkGuess(prompt: PracticePrompt, guess: RecognitionGuess): GuessCheck`
  - `interface RecognitionScore { readonly correct: number; readonly attempts: number }`
  - `const EMPTY_SCORE: RecognitionScore` (`{ correct: 0, attempts: 0 }`)
  - `function addResult(score: RecognitionScore, check: GuessCheck): RecognitionScore`
  - `function recognitionSounds(voicing: readonly FretPosition[]): number[][]`: first the block chord, then one single-note chord per note from the lowest string to the highest.

- [ ] **Step 1: Write the failing tests** in `src/core/triadRecognition.test.ts`:
  - `checkGuess` on a prompt built with `buildPrompt(1, 5, 'min', 'first')` (from `./practice`):
    - guess `{ quality: 'min', inversion: 'first' }` → `{ qualityCorrect: true, inversionCorrect: true, correct: true }`
    - guess `{ quality: 'maj', inversion: 'first' }` → `{ qualityCorrect: false, inversionCorrect: true, correct: false }`
    - guess `{ quality: 'min', inversion: 'second' }` → `{ qualityCorrect: true, inversionCorrect: false, correct: false }`
  - `addResult(EMPTY_SCORE, correctCheck)` → `{ correct: 1, attempts: 1 }`; `addResult({ correct: 1, attempts: 1 }, wrongCheck)` → `{ correct: 1, attempts: 2 }`; the input object is not mutated.
  - `recognitionSounds` with positions given in the order `[{string: 2, fret: 2}, {string: 0, fret: 3}, {string: 1, fret: 2}]` returns 4 entries: entry 0 has length 3 and equals `chordFrequencies` of the input sorted by `string`; entries 1..3 each have length 1 and are those frequencies in ascending string order (0, 1, 2).
- [ ] **Step 2: Run** `npx vitest run src/core/triadRecognition.test.ts`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** the interfaces above in `src/core/triadRecognition.ts`. `recognitionSounds` sorts a copy by `string` ascending before computing frequencies.
- [ ] **Step 4: Run** `npx vitest run src/core/triadRecognition.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit** `feat: add the triad recognition core (guess check, score, sound sequence)`.

### Task 2: Recognition panel

**Files:**
- Create: `src/ui/TriadRecognition.tsx`
- Test: `src/ui/TriadRecognition.test.tsx` (jsdom docblock, Testing Library like `PracticePanel.test.tsx`)
- Modify: the shared stylesheet only if needed for the two answer rows (follow existing class patterns).

**Interfaces:**
- Consumes: Task 1 exports; `generatePrompt`, `triadVoicing`, `DEFAULT_SETTINGS`, `PRACTICE_QUALITIES`, `PRACTICE_INVERSIONS`, `TRIAD_STRING_SETS`, `PracticeSettings`, `PracticePrompt` from `../core/practice`; `QUALITY_NAMES`, `INVERSION_NAMES`, `capitalize` from `./practiceText`; `ChordPlayer`, `createPluckPlayer` from `./pluckPlayer`; `Fretboard`; `DisplayMode`, `HighlightedPosition`, `computeChordHighlights` from `./highlights`.
- Produces:
  - `type RecognitionMode = 'see' | 'hear' | 'both'`
  - `interface TriadRecognitionProps { labelMode: DisplayMode; fretCount: 12 | 24; random?: () => number; createPlayer?: () => ChordPlayer | null }`
  - `export function TriadRecognition(props: TriadRecognitionProps): JSX.Element`

Behaviour (copy is exact):

- Mode radio group, `aria-label="Modo de ejercicio"`, options "Ver", "Escuchar", "Ver y escuchar"; default "Ver y escuchar". When `createPlayer()` returns `null`, "Escuchar" and "Ver y escuchar" are disabled, "Ver" is selected and the note "El sonido no está disponible en este equipo." is shown. Create the player once on mount and `dispose()` it on unmount, as `VoiceLeadingPanel.tsx` does.
- Filters: quality checkboxes (`capitalize(QUALITY_NAMES[q])`) and string-set checkboxes with the same labels Práctica uses for its string sets; reuse Práctica's label helper if it is exported, otherwise export it from `practiceText.ts` without changing its output. The last checked box in each group is disabled. Settings passed to `generatePrompt` are `{ qualities, inversions: PRACTICE_INVERSIONS, stringSets }`.
- Round: on mount and on "Siguiente", `generatePrompt(settings, random, previous)`. Changing the mode or a filter starts a new round and keeps the score.
- Question view: heading "¿Qué tríada es?". In "see" and "both" the fretboard shows the voicing with every dot `{ role: 'other', label: '' }`; in "hear" the fretboard has no highlights. In "hear" and "both" the sound plays when the round starts (`player.playChords(recognitionSounds(voicing))`) and the button "Escuchar de nuevo" replays it; in "see" there is no sound and no such button.
- Answer: two groups of toggle buttons with `aria-pressed`: `aria-label="Tipo"` with one button per enabled quality (`capitalize(QUALITY_NAMES[q])`), and `aria-label="Inversión"` with the three `capitalize(INVERSION_NAMES[i])`. "Comprobar" is disabled until one of each is chosen.
- After "Comprobar": the score is updated once; the answer buttons and "Comprobar" are disabled. Feedback text:
  - all right: `¡Correcto! Es ${note} ${QUALITY_NAMES[quality]}, ${INVERSION_NAMES[inversion]}.`
  - otherwise: `Es ${note} ${QUALITY_NAMES[quality]}, ${INVERSION_NAMES[inversion]}.` preceded by `Tipo: correcto.` / `Tipo: incorrecto.` and `Inversión: correcta.` / `Inversión: incorrecta.`
  - The fretboard now shows the voicing with labels and roles from `computeChordHighlights` filtered to the voicing positions (as `PracticePanel` does for its reveal), in every mode including "hear". "Siguiente" appears.
- Score line: `Aciertos: ${correct} de ${attempts}` and a "Reiniciar" button that sets `EMPTY_SCORE` and starts a new round.

- [ ] **Step 1: Write the failing tests** in `src/ui/TriadRecognition.test.tsx`, using a fixed `random` (for example `() => 0`) and a fake `createPlayer` returning `{ playChords: vi.fn(), stop: vi.fn(), dispose: vi.fn() }`:
  - `starts in "Ver y escuchar", draws three unlabeled non-root dots and plays the sound once`: 3 dots, none with a label, none with the root class; `playChords` called once with 4 chords.
  - `"Escuchar" draws nothing until checking`: after selecting "Escuchar", no dots; after answering and "Comprobar", 3 dots.
  - `"Ver" plays nothing and has no replay button`.
  - `"Escuchar de nuevo" replays the same sound`: second `playChords` call has the same argument as the first.
  - `"Comprobar" is disabled until a type and an inversion are chosen`.
  - `a fully right answer says ¡Correcto! and scores 1 de 1`: pick the prompt's quality and inversion (derive them from the generated prompt via `generatePrompt(DEFAULT_SETTINGS, random)` in the test).
  - `a half right answer names which part failed and scores 0 de 1`: right quality, wrong inversion → text contains `Tipo: correcto.` and `Inversión: incorrecta.`; `Aciertos: 0 de 1`.
  - `answer buttons lock after checking`: all type and inversion buttons and "Comprobar" are disabled.
  - `"Siguiente" starts a new round and keeps the score`.
  - `"Reiniciar" resets the score to 0 de 0`.
  - `type buttons follow the quality filter and the last quality cannot be unchecked`: uncheck every quality except "Menor" → only the "Menor" type button remains and its checkbox is disabled.
  - `without Web Audio the sound modes are disabled`: `createPlayer: () => null` → "Escuchar" and "Ver y escuchar" disabled, "Ver" checked, note text present.
  - `disposes the player on unmount`.
- [ ] **Step 2: Run** `npx vitest run src/ui/TriadRecognition.test.tsx`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `TriadRecognition` in `src/ui/TriadRecognition.tsx` per the behaviour above.
- [ ] **Step 4: Run** `npx vitest run src/ui/TriadRecognition.test.tsx`, then `npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 5: Commit** `feat: add the triad recognition panel`.

### Task 3: Tab wiring and docs

**Files:**
- Modify: `src/app/App.tsx` (the `Tab` union at line 28, the tab list, the controls condition at line 155, the panel switch)
- Modify: `src/app/App.test.tsx`, `src/app/spanish.test.tsx` (if it enumerates tabs)
- Modify: `CHANGELOG.md` (Unreleased section), `docs/superpowers/STATUS.md` (where-we-stopped and tab count), `README.md` if it lists the tabs

**Interfaces:**
- Consumes: `TriadRecognition` from Task 2.
- Produces: tab id `'recognition'`, label "Reconocer tríadas", placed right after "Práctica".

- [ ] **Step 1: Write the failing tests**: in `App.test.tsx`, `opens the "Reconocer tríadas" tab and shows its question` (click the tab → heading "¿Qué tríada es?" is present); if `spanish.test.tsx` walks every tab, add the new one so its no-English guard covers it.
- [ ] **Step 2: Run** `npx vitest run src/app`. Expected: FAIL.
- [ ] **Step 3: Implement** the wiring: add `'recognition'` to `Tab`, the tab button after "Práctica", include it in the controls condition so the "Notas / Intervalos" display mode and fret count controls show, render `<TriadRecognition labelMode={mode} fretCount={fretCount} />`.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build`. Expected: all tests pass, no type errors, build ok.
- [ ] **Step 5: Update docs**: CHANGELOG Unreleased entry "Nueva pestaña Reconocer tríadas" described in English like the other entries; STATUS.md: nine tabs, new test totals, next step "owner tries Reconocer tríadas"; README tab list if present.
- [ ] **Step 6: Commit** `feat: add the "Reconocer tríadas" tab` (code and tests) and `docs: record the triad recognition tab` (docs).

---

## Progress log

- 2026-11-13: plan written (`8728289`).
- 2026-11-13: Task 1 (core: guess check, score, sound sequence) implemented in `9fdefc2`.
- 2026-11-13: Task 2 (the recognition panel) implemented in `ecc8859`.
- 2026-11-13: Task 3 (the tab wired into `App`) implemented in `2525f2c`; docs recorded in `27d32d8`.
- 2026-11-13: final review fix wave (`eb71a10`, `4afac23`, `99dc72e`, plus a docs commit): score, mode and filters lifted into `App` like "Conducción de voces" (they were lost on every tab switch); the chosen answer is now visible (accent border and text, still legible when locked); the next prompt is computed outside the state updater; the panel uses `DEFAULT_SETTINGS`; the no-audio note sits outside the radio group; new tests for the revealed labels, `stop()` on a new round and on a mode change, the last-string-set filter, the tab-switch persistence and the Spanish guard after answering. Full suite: 45 test files, 1118 tests; `tsc` and `npm run build` clean. Owner check (by sight, by ear, both) pending.
