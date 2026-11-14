# Visual redesign, stage 2 (practice screens) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the four practice tabs (Marcar tríadas, Reconocer tríadas, Intervalos, Conducción de voces) one layout: a page header with title, score ring, "Aciertos: N de M" and a session streak; the prompt card; the fretboard; answers; an action row; and a colored feedback banner with a short animation; plus keyboard shortcuts.

**Architecture:** Three small shared pieces (`PracticeHeader`, `FeedbackBanner`, the `usePracticeKeys` hook) and one pure helper (`nextStreak`) are built first; each practice component then adopts them in its own task. Scores stay where they live today (Recognition and Voice leading lifted to `App`, Marcar tríadas local); each streak lives next to its score. Icons and the ring are pure CSS (no SVG and no icon text), so existing tests that read `textContent` or the first `svg` keep working.

**Tech Stack:** Vite + React 19 + TypeScript + Vitest (jsdom tests opt in with a docblock) + Testing Library.

**Spec:** `docs/superpowers/specs/2026-11-14-visual-redesign-design.md` (stage 2). Visual reference: `design/mockup-v1.html` (page "Reconocer tríadas"; serve with `npm run dev`, open `/design/mockup-v1.html`). Stage 1 plan and its Progress log: `docs/superpowers/plans/2026-11-14-visual-redesign-foundation.md`.

## Global Constraints

- UI copy in neutral Spanish with tú; code, identifiers, comments, test titles, commits, docs in English; conventional commits; no AI attribution in commits. Strict TDD.
- Keep every existing visible text, button name and selector the tests use: `.practice-title`, `.practice-body`, `.practice-score` (text exactly `Aciertos: N de M`), `.recognition-feedback`, `.voice-results`, `[role="status"]` (Marcar tríadas keeps exactly one, its first), button names "Comprobar", "Comprobar progresión", "Mostrar respuesta", "Siguiente", "Repetir", "Repetir progresión", "Reiniciar", "Escuchar de nuevo", "Escuchar la mía", "Escuchar la recomendada".
- Button and pill `textContent` stays exactly the label: shortcut hints go in `aria-keyshortcuts`, never as text inside the control.
- No new `<svg>` before the fretboard: the ring and the banner icon are CSS only (`conic-gradient`, `::before`).
- Animations ≤ 400 ms, using `--ease`; the existing reduced-motion rule turns them off.
- Stage 1 pieces to reuse: tokens (`--ok`, `--ok-soft`, `--bad`, `--bad-soft`, `--radius-m`, `--ease`, …), `Button`/`Pill` (`src/ui/Button.tsx`).
- Intervalos has no right/wrong answer today; it gets the header (title only), prompt card and action row, but no score, streak or banner (spec non-goal: no new features).
- Every task ends with `npm test`, `npx tsc --noEmit`, `npm run build` green; `src/app/spanish.test.tsx` passes.

## Review Focus

1. A shortcut must not fire twice or hijack typing: Enter or Space on a focused button, radio, tab or checkbox, and any key in the Intervalos "Segundos" number input, are ignored by `usePracticeKeys` — Task 2 tests `ignores Enter on a focused button` and `ignores keys typed into inputs`.
2. Shortcuts only act on the visible tab: switching tabs unmounts the panel and removes its listener — Task 2 test `removes the listener on unmount`.
3. Shortcuts respect the screen's rules: choosing an answer after checking, or checking before both answers are chosen, does nothing — Task 3 tests `shortcuts cannot change a checked answer` and `Enter does nothing until type and inversion are chosen`.
4. The streak follows what the score counts: only the first check of a round counts (Marcar tríadas and Conducción de voces), a reveal is a miss, and "Reiniciar" resets the streak too — tests in Tasks 3, 4, 5.
5. The streak survives a tab change wherever the score does (Recognition and Voice leading) — Task 3 and Task 5 App tests `keeps the streak across tab changes`.

---

### Task 1: Shared header, banner and streak helper

**Files:**
- Create: `src/core/streak.ts`, `src/core/streak.test.ts`
- Create: `src/ui/PracticeHeader.tsx`, `src/ui/PracticeHeader.test.tsx`
- Create: `src/ui/FeedbackBanner.tsx`, `src/ui/FeedbackBanner.test.tsx`
- Modify: `src/app/styles.css` (`.practice-header`, `.score-ring`, `.streak`, `.feedback`, `.feedback-correct`, `.feedback-incorrect`, `.feedback-neutral`, keyframes `feedback-in`, `shake`, `bump`; look from the mockup)

**Interfaces:**
- Produces:
  - `nextStreak(current: number, correct: boolean): number` — `correct ? current + 1 : 0`.
  - `interface HeaderScore { correct: number; total: number }`
  - `PracticeHeader(props: { title: string; score?: HeaderScore; streak?: number }): React.JSX.Element` — `<header className="practice-header">` with `<h2>{title}</h2>`; when `score` is given: a `div.score-ring` (`aria-hidden="true"`, CSS custom property `--ratio` = correct/total, 0 when total is 0), `<p className="practice-score">Aciertos: {correct} de {total}</p>`, and when `streak` is given `<span className="streak">Racha: {streak}</span>`. The `streak` span gets the class `is-bumped` for one render after it grows (re-triggers the `bump` animation).
  - `type FeedbackTone = 'neutral' | 'correct' | 'incorrect'`
  - `FeedbackBanner(props: { tone: FeedbackTone; className?: string; children: React.ReactNode }): React.JSX.Element` — `<div role="status" className="feedback feedback-{tone} {className}">{children}</div>`; the ✓ / ✕ icon is drawn by CSS `::before` on `.feedback-correct` / `.feedback-incorrect`; `.feedback-incorrect` also runs `shake`.

- [ ] **Step 1: Write the failing tests.**
  - `streak.test.ts`: `grows on a right answer` (2, true → 3); `resets on a wrong answer` (5, false → 0).
  - `PracticeHeader.test.tsx`: `renders the title as a heading` (role heading level 2); `shows Aciertos: N de M` (`.practice-score` text exactly `Aciertos: 3 de 4`); `sets the ring ratio` (`--ratio` is `0.75`; `0` for 0 de 0); `shows the streak` (`Racha: 2`); `renders no score when none is given`; `renders no svg`.
  - `FeedbackBanner.test.tsx`: `is a status region with the tone class`; `keeps the children text exactly` (`textContent` equals `Correcto.`); `adds a custom className`.
- [ ] **Step 2: Run** `npx vitest run src/core/streak.test.ts src/ui/PracticeHeader.test.tsx src/ui/FeedbackBanner.test.tsx` — expected: FAIL (modules missing).
- [ ] **Step 3: Implement** the three modules and their CSS.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — green.
- [ ] **Step 5: Commit** `feat: add the practice header, feedback banner and streak helper`.

### Task 2: Keyboard shortcut hook

**Files:**
- Create: `src/ui/usePracticeKeys.ts`, `src/ui/usePracticeKeys.test.tsx`

**Interfaces:**
- Produces: `usePracticeKeys(bindings: Readonly<Record<string, () => void>>): void` — adds one `keydown` listener on `document` while mounted; the key is `event.key` lowercased (`'enter'`, `'arrowright'`, `' '`, `'1'`, `'q'`, …). It does nothing when a modifier (Ctrl, Alt, Meta) is held, when the event target is an `input`, `textarea`, `select` or `[contenteditable]`, and, for `'enter'` and `' '`, when the target is a `button`, `[role="radio"]`, `[role="tab"]` or `[role="checkbox"]`. When it runs a binding it calls `preventDefault()`. It always uses the latest `bindings` (ref), so callers may pass a new object each render.

- [ ] **Step 1: Write the failing tests:** `runs the bound action for a key`; `matches keys case-insensitively` (`Q` runs `q`); `ignores keys typed into inputs` (target an `<input type="number">`); `ignores Enter on a focused button`; `ignores keys with Ctrl held`; `uses the latest bindings after a rerender`; `removes the listener on unmount`.
- [ ] **Step 2: Run** `npx vitest run src/ui/usePracticeKeys.test.tsx` — FAIL.
- [ ] **Step 3: Implement** the hook.
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — green.
- [ ] **Step 5: Commit** `feat: add a keyboard shortcut hook for practice screens`.

### Task 3: Reconocer tríadas adopts the layout

**Files:**
- Modify: `src/ui/TriadRecognition.tsx`, `src/ui/TriadRecognition.test.tsx`
- Modify: `src/app/App.tsx`, `src/app/App.test.tsx` (lift `recognitionStreak`)
- Modify: `src/app/styles.css` (`.pill.is-right`, `.pill.is-wrong`, `.shortcut-hint`)

**Interfaces:**
- Consumes: `PracticeHeader`, `FeedbackBanner`, `nextStreak` (Task 1); `usePracticeKeys` (Task 2).
- Produces: new `TriadRecognition` props `streak: number` and `onStreakChange: (streak: number) => void`; `App` holds `recognitionStreak` beside `recognitionScore`.

Layout order: `PracticeHeader` (title "Reconocer tríadas", score from `RecognitionScore` as `{ correct, total: attempts }`, streak) → mode radios → prompt card (`¿Qué tríada es?`, "Escuchar de nuevo") → fretboard → Tipo and Inversión pill groups → action row (primary "Comprobar", secondary "Siguiente" after checking, ghost "Reiniciar") → `FeedbackBanner` with `className="recognition-feedback"`, tone from `check.correct`, same lines as today → `<p className="shortcut-hint">Atajos: 1–5 tipo · Q W E inversión · Enter comprueba · → siguiente · Espacio escucha.</p>` → settings fieldsets.

Shortcuts: `1`…`5` choose the n-th quality button shown (only the enabled qualities, in display order); `q`/`w`/`e` choose root/first/second inversion; `enter` checks; `arrowright` runs "Siguiente" only after checking; `' '` replays when a sound mode is on and a player exists. Each pill and button gets `aria-keyshortcuts`. After checking, the chosen pill gets `is-wrong` if that part was wrong, and the right option gets `is-right` (for an augmented prompt every inversion counts as right, so the chosen one gets `is-right`).

Streak: `onStreakChange(nextStreak(streak, result.correct))` on check; "Reiniciar" also calls `onStreakChange(0)`.

- [ ] **Step 1: Write the failing tests:** `shows the tab title and score in the header` (heading "Reconocer tríadas", `getByText('Aciertos: 0 de 0')` still works); `Reiniciar sits in the action row and resets score and streak`; `a right answer shows a correct banner and grows the streak` (`.recognition-feedback` has `feedback-correct`; text `Racha: 1`); `a wrong answer shows an incorrect banner and resets the streak`; `marks the chosen wrong pill and the right pill after checking`; `keys choose type and inversion and Enter checks` (dispatch `keydown` on `document`: `2`, `w`, `Enter`); `shortcuts cannot change a checked answer`; `Enter does nothing until type and inversion are chosen`; `ArrowRight starts the next round only after checking`; `Space replays the sound`; in `App.test.tsx` `keeps the streak across tab changes`.
- [ ] **Step 2: Run** `npx vitest run src/ui/TriadRecognition.test.tsx src/app/App.test.tsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — green.
- [ ] **Step 5: Commit** `feat: give the triad recognition tab the shared practice layout`.

### Task 4: Marcar tríadas adopts the layout

**Files:**
- Modify: `src/ui/PracticePanel.tsx`, `src/ui/PracticePanel.test.tsx`

**Interfaces:**
- Consumes: `PracticeHeader`, `FeedbackBanner`, `nextStreak`, `usePracticeKeys`.

Layout order: `PracticeHeader` (title "Marcar tríadas", local score `{ correct, total }`, local streak) → prompt card (`.practice-title`, `.practice-body` unchanged) → fretboard → action row (primary "Comprobar", secondary "Mostrar respuesta", secondary "Siguiente") → `FeedbackBanner` with `className="practice-status"` replacing the current `p.practice-status` (same texts; tone `neutral` for the instruction and for a revealed answer, `correct` for "Correcto.", `incorrect` for the incorrect text) → answer section → settings. It stays the only `[role="status"]` in the panel. Shortcuts: `enter` checks (when three marks are set and not locked), `arrowright` runs "Siguiente". Streak: updated only when a check or reveal is counted (the existing `counted` rule); a reveal counts as a miss.

- [ ] **Step 1: Write the failing tests:** `shows the tab title and score in the header`; `the status line is a banner with the outcome tone`; `a counted right check grows the streak and a reveal resets it`; `a second check of the same round does not change the streak`; `Enter checks and ArrowRight moves on`.
- [ ] **Step 2: Run** `npx vitest run src/ui/PracticePanel.test.tsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit` — green.
- [ ] **Step 5: Commit** `feat: give the triad marking tab the shared practice layout`.

### Task 5: Conducción de voces adopts the layout

**Files:**
- Modify: `src/ui/VoiceLeadingPanel.tsx`, `src/ui/VoiceLeadingPanel.test.tsx`, `src/ui/voiceLeadingText.ts` (two banner strings)
- Modify: `src/app/App.tsx`, `src/app/App.test.tsx` (lift `voiceStreak`)

**Interfaces:**
- Consumes: `PracticeHeader`, `FeedbackBanner`, `nextStreak`, `usePracticeKeys`.
- Produces: new `VoiceLeadingPanel` props `streak: number`, `onStreakChange: (streak: number) => void`; `voiceLeadingText.ts` exports `RESULT_CORRECT = '¡Correcto! Cada voz fue a la nota más cercana.'` and `RESULT_INCORRECT = 'Algunas voces pueden moverse menos. Revisa los cambios de abajo.'`.

Layout order: `PracticeHeader` (title "Conducción de voces", score `{ correct, total }`, streak) → prompt card (unchanged) → chord steps → fretboard → action row (primary "Comprobar progresión", secondary "Repetir progresión", secondary "Siguiente", secondary listen buttons) → after checking a `FeedbackBanner` (tone from `result.correct`, text `RESULT_CORRECT` / `RESULT_INCORRECT`) → `.voice-legend`, `.voice-hint`, `.voice-results` → settings. Shortcuts: `enter` checks when every chord is complete, `arrowright` runs "Siguiente". Streak updates only on the counted (first) check.

- [ ] **Step 1: Write the failing tests:** `shows the tab title and score in the header`; `a right progression shows the correct banner and grows the streak`; `a wrong progression shows the incorrect banner and resets the streak`; `checking again after Repetir progresión does not change the streak`; `Enter checks and ArrowRight moves on`; `container.querySelector('svg')` is still the fretboard (keep the existing viewBox test green); App `keeps the streak across tab changes`.
- [ ] **Step 2: Run** `npx vitest run src/ui/VoiceLeadingPanel.test.tsx src/app/App.test.tsx` — FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — green.
- [ ] **Step 5: Commit** `feat: give the voice-leading tab the shared practice layout`.

### Task 6: Intervalos adopts the layout, docs

**Files:**
- Modify: `src/ui/IntervalPractice.tsx`, `src/ui/IntervalPractice.test.tsx`
- Modify: `README.md`, `CHANGELOG.md` (Unreleased), `docs/superpowers/STATUS.md` (where we stopped)

**Interfaces:**
- Consumes: `PracticeHeader` (title only), `usePracticeKeys`.

Layout: `PracticeHeader` (title "Intervalos", no score) → prompt card (unchanged `.interval-start`, `.interval-name`, `.interval-countdown`) → action row (secondary "Repetir", primary "Siguiente") → timer settings. Shortcuts: `arrowright` runs "Siguiente", `' '` runs "Repetir"; typing in the "Segundos" input must not trigger them.

- [ ] **Step 1: Write the failing tests:** `shows the tab title as a heading`; `Siguiente is the primary action`; `ArrowRight moves on and Space repeats`; `typing in Segundos triggers no shortcut`.
- [ ] **Step 2: Run** `npx vitest run src/ui/IntervalPractice.test.tsx` — FAIL.
- [ ] **Step 3: Implement**; then update README (shortcuts per practice tab), CHANGELOG Unreleased (shared practice layout, banner, streak, shortcuts), STATUS (stage 2 done on `feat/redesign-practice`, not merged; stage 3 fretboard next).
- [ ] **Step 4: Run** `npm test`, `npx tsc --noEmit`, `npm run build` — green. The controller checks the four tabs in the browser at 1280×800 and 900×600.
- [ ] **Step 5: Commit** `feat: give the interval tab the shared practice layout`.

## Progress log

2026-11-14, executed subagent-driven on `feat/redesign-practice` (base `e05efaf`):

- Task 1 (`314c101`): `PracticeHeader`, `FeedbackBanner`, `nextStreak`. Review approved.
- Task 2 (`5ce52bf`): `usePracticeKeys` (also ignores `defaultPrevented` and auto-repeat events). Review approved.
- Task 3 (`f4f65c7`): Reconocer tríadas layout, streak lifted to `App`, full shortcuts, result-marked pills. Review approved.
- Task 4 (`36272c6`): Marcar tríadas layout, local streak, Enter/→. Review approved.
- Task 5 (`db38d76`): Conducción de voces layout, banner strings, streak lifted to `App`. Review approved.
- Task 6 (`40f51b8`): Intervalos layout (title only), Space/→, docs. Review approved.
- Controller browser check: shortcuts, banners and pill marks work; no horizontal scroll at 900x600; found the page title smaller than the prompt and an empty banner box after a reveal.
- Final whole-branch review (Opus): with fixes. Fix wave `0cc8611`: clicked buttons, pills, fretboard hit targets and sidebar tabs no longer take focus (so Enter/Space shortcuts work after a mouse click); title 1.75rem and prompts 1.6rem; empty banner hidden; `aria-keyshortcuts` everywhere; per-tone pop animations; `@property --ratio`; Space only bound when sound is on; docs corrected. 53 files / 1224 tests, tsc clean, build OK. Verified in the browser with real clicks then Enter.

Rulings:
- `usePracticeKeys` ignores `defaultPrevented` and auto-repeat events.
- Mouse down on buttons, pills, fretboard hit targets and sidebar tabs does not move focus; keyboard Tab focus is unchanged.
- Left for later: banners that mount already filled (screen-reader announcement), shortcut hint only on Reconocer tríadas.
- Residual (owner decision pending): Segmented radios, voice-leading chord step buttons and the native mode radios still take focus on click, so Enter/Space are swallowed until the next click elsewhere.

Deferred minors: streak bump relies on a re-render (`key={streak}` would be structural); hook assigns its ref during render; no tests for a filtered 1–5 mapping, Space without a player, Enter while locked, banner removal after Siguiente/Repetir, or Space restarting the countdown; `../core/streak` import order.
