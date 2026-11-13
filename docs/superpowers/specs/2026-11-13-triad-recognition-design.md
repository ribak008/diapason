# Triad recognition tab ("Reconocer tríadas"): design

Date: 2026-11-13. Status: approved by the owner on 2026-11-13.

## Intent and why

The owner studies triads on adjacent strings and their inversions with a video course. The existing "Práctica" tab trains *production* (given a name, mark the triad on the fretboard). This tab trains the opposite skill, *recognition*: the app presents a triad and the owner names its quality and inversion, by sight, by ear, or both.

## Goals

- A new tab, "Reconocer tríadas", next to the existing ones.
- Three modes, chosen before or between rounds:
  - **Ver**: the triad is drawn on the fretboard, no sound.
  - **Escuchar**: the triad sounds; the fretboard stays empty until the answer is checked.
  - **Ver y escuchar**: drawn and played.
- Each round the owner answers **both** quality and inversion (root position, first, second), then presses "Comprobar".
- After checking: the app says which parts were right or wrong, reveals the triad on the fretboard with its full name, and offers "Escuchar de nuevo" and "Siguiente".
- Sound: block chord first, then arpeggiated low to high; a replay button is always available in modes with sound.
- A session-only score: correct answers out of attempts (both parts must be right to count).

## Non-goals

- Saved progress across sessions (that is B.4, separate work).
- Any change to the "Práctica" tab.
- Non-adjacent string sets, seventh chords or open-string voicings.

## Anti-goals

- The question must not give away the answer: while answering, dots carry no labels (no note names, no interval names), and the tab's prompt never names the triad.
- In "Escuchar" nothing on screen may hint at the shape before checking.

## Constraints

- Reuse the Práctica generator and settings from `src/core/practice.ts` (`generatePrompt`, `triadVoicing`, `PracticeSettings`, `PRACTICE_QUALITIES`, `PRACTICE_INVERSIONS`, `TRIAD_STRING_SETS`) and the plucked sound from `src/ui/pluckPlayer.ts`.
- Same filters as Práctica: which qualities and which adjacent string sets can appear. The quality buttons offered are exactly the enabled qualities, which includes "mayor con quinta bemol" (`majb5`) when enabled.
- Stack and conventions as in the rest of the app: Vite + React + TypeScript + Vitest, strict TDD, UI in neutral Spanish with tú, code and docs in English.

## Approaches

1. **New tab with its own component** (chosen): a `TriadRecognition` panel plus a small pure core module for round state and answer checking, reusing the generator and the pluck player. Each tab does one thing and Práctica is untouched.
2. A "Marcar / Reconocer" mode inside Práctica: one fewer tab, but one already large component would carry two opposite flows; harder to maintain and test.

The owner picked approach 1.

## Builder's calls (owner may correct)

- Labels: unlabeled dots while answering; after checking, labels follow the global "Notas / Intervalos" display mode.
- Default mode on first open: "Ver y escuchar".
- Default filters: Práctica's `DEFAULT_SETTINGS`.
- Changing mode or filters starts a new round and keeps the score; a "Reiniciar" button resets the score.
- If audio is unavailable (no Web Audio), "Escuchar" and "Ver y escuchar" are disabled with a short explanation, and "Ver" still works.
- Arpeggio timing reuses the existing pluck player constants unless they sound wrong in the owner's test.

## Left to the builder

File layout inside `src/core` and `src/ui`, test structure, exact Spanish wording of feedback messages (neutral, tú), and wiring the tab into `src/app/App.tsx` (including whether the shared display-mode control shows on this tab).
