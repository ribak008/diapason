# Interval practice and prompt highlighting: design

Date: 2026-10-20. Owner: studies guitar and wants to train interval recognition by ear and by name, away from the fretboard.

## Intent

Add an ear-and-name training tab ("Intervalos") where the app shows a random start note and a random interval name, plays the two notes, and the owner finds them on the real guitar. The fretboard drawing is not needed: the guitar in the owner's hands is the interface. Also fix a readability problem in the existing Práctica tab: the open-string note in the prompt ("Cuerda 5 (A), nota D") is confused with the requested note.

## Goals

1. A new tab "Intervalos" with random ascending intervals and synthesized sound.
2. Práctica prompt: remove the open-string note and highlight the requested note and the chord quality.

## Non-goals

- No fretboard in the Intervalos tab.
- No descending or harmonic (simultaneous) intervals.
- No answer checking, scoring, streaks or saved progress in Intervalos.
- No audio in any other tab, no sampled audio files, no new runtime dependencies.
- No settings (interval subset, tempo, instrument) in this version.

## Anti-goals

- The sound must never start unexpectedly in a way that breaks the browser's autoplay rules and leaves the tab silent with no way to recover.
- The highlight must not change the accessible text of the prompt in a way that breaks screen-reader reading (the words stay in one sentence).

## Interval practice

### Behavior

- The tab shows: the start note name (letter notation, like the rest of the app), the interval name, a **Repetir** button and a **Siguiente** button.
- Each prompt is a random start note (one of the 12 pitch classes) and a random interval of the 12 ascending intervals from a minor second to the octave: segunda menor, segunda mayor, tercera menor, tercera mayor, cuarta justa, cuarta aumentada, quinta justa, sexta menor, sexta mayor, séptima menor, séptima mayor, octava justa. Wording is neutral Spanish.
- Sound: the start note plays, then the arrival note (start note plus the interval's semitones, always higher), one after the other. The start note's octave is chosen so both notes stay in a comfortable guitar range (builder's call, for example the start note between E3 and D#4, so the arrival note is at most D#5).
- **Repetir** plays the same pair again. **Siguiente** picks a new random prompt and plays it. Pressing **Repetir** or **Siguiente** while a pair is still sounding cuts the old pair and starts the new one (no overlapping).
- Do not repeat the exact same prompt (same start note and interval) twice in a row.
- Entering the tab shows the first prompt. Whether it plays at once or waits for the first button press is decided by the browser's autoplay rules: if audio is blocked, the tab still shows the prompt and **Repetir** plays it (owner-approved assumption: "plays on entering, or on the first button press if the browser blocks it").
- Leaving the tab stops any sound. State (current prompt) resets when leaving the tab, like the other tabs' selectors.

### Sound

- Generated in the app with the Web Audio API (oscillator plus a short gain envelope so notes do not click). A simple, clear timbre; the builder picks it. About 0.8 s per note with a short gap, builder's call.
- Pitch uses equal temperament, A4 = 440 Hz. A pure function maps a note (pitch class plus octave) to a frequency, unit-tested without audio.
- The audio engine is isolated behind a small interface so the UI and the random-prompt logic are testable without a real AudioContext (jsdom has none).
- Works in the browser and in the Tauri desktop shell (a WebView2 page; no native audio).

### Structure (builder's call, matching the repo layout)

- `src/core`: pure TypeScript: the list of 12 intervals (name, semitones), random prompt generation with an injectable random source, note-to-frequency.
- `src/ui`: the tab component, a thin audio player, interval Spanish names.
- The no-English guard test in the repo must keep passing.

## Práctica prompt changes

- Title changes from `Cuerda 5 (A), nota D` to `Cuerda 5, nota D`: the open-string note is removed.
- The requested note (`D`) is highlighted in yellow.
- The chord quality word in the body line ("Acorde **mayor**, primera inversión") is highlighted in a single accent color for every quality (owner decision: one color, it only marks the feature).
- The two highlight colors are CSS variables next to the existing ones; the builder picks values with enough contrast on the panel background in the app's theme. The yellow should read as yellow (the app already has a `--gold`; reuse it if it fits).
- Existing tests that assert the old title (`Cuerda 5 (A), nota D`) are updated. The fretboard's own string labels (`Cuerda 5 (A), traste 3`) are not part of this change and stay.
- The text content of the title and the body (without markup) is the sentence above, so tests can still read it with `textContent`.

## Constraints

- Stack and conventions of the repo: Vite, React, TypeScript, Vitest; strict TDD is enabled; code, comments, identifiers, docs and commits in English; UI copy in neutral Spanish with "tú", never voseo; conventional commits, no AI attribution lines.
- Plain-language handoff rules in `docs/superpowers/STATUS.md` apply (update STATUS, CHANGELOG and the plan's Progress log).

## Left to the builder

- Branch base (the desktop branch is not yet merged to `main`), timbre, exact durations, octave range, tab label placement and styling, file names, and the exact highlight colors.

## Open questions

None for the owner.
