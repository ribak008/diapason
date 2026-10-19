# Diapason: Design Spec

Date: 2026-10-19
Status: Draft for owner review. Written retroactively: the music-theory core (steps 1-4) was built before this spec existed. Sections marked **As built** describe code that already exists and passes its tests; everything else is a proposal.

## 1. Purpose

A personal Windows desktop app to learn the guitar fretboard: where each note lives, how intervals and scales are laid out, and how chords are built and named.

- **User:** the owner only. Not distributed or sold.
- **Instrument:** 6-string guitar, standard tuning (E A D G B E). Tuning is data, so alternatives can be added later without redesign.
- **Success criteria:**
  1. Picking a note highlights every position of that note on the neck.
  2. Picking a root and a scale shows the scale notes, with the root visually distinct, labeled as note names, scale degrees or intervals.
  3. Entering a chord on the neck (one fret per string) names the chord, including inversions and alternatives.
  4. The theory logic is correct and covered by automated tests.
  5. It runs as a Windows desktop app.

## 2. Scope

### In scope (v1)
1. **Fretboard + notes**: highlight all positions of one note.
2. **Scales and intervals**: major, natural/harmonic/melodic minor, the seven modes, major/minor pentatonic, blues.
3. **Chord detector**: input is a voicing, one fret per string; each string is open (0), fretted, or muted (X).

### Out of scope (v1)
Practice/quiz mode, audio playback, other instruments, alternative tunings in the UI, saving progress.

## 3. Decisions

| # | Decision | Reason | Rejected alternative |
|---|----------|--------|----------------------|
| D1 | Tauri + React + TypeScript + Vite, Vitest | Small installer, SVG suits a fretboard, owner already works in TypeScript | Electron (heavier); .NET WPF/WinUI (awkward to draw, no TS reuse) |
| D2 | Pure `core` separated from UI and shell | Testability; theory outlives any UI choice | Logic inside components |
| D3 | Chord input: one fret per string, with open and mute | Matches real playing; bass is the lowest sounding string, so slash chords are correct | Free multi-note per string (loses real bass, allows unplayable chords) |
| D4 | Fretboard horizontal only | Owner's preference. Nut on the left, frets increase rightward, high E string on top (tablature view) | Vertical chord-diagram view |
| D5 | Fret count selectable, 12 or 24, default 24 | Owner's preference | Fixed count |
| D6 | Core string index 0 = lowest string; the UI flips it for drawing | One convention, documented in `tuning.ts` | Per-module conventions |
| D7 | Web-first delivery; Tauri shell added after Rust and MSVC Build Tools are installed | Neither is installed on this machine (checked 2026-10-19). Installing them changes the system, so it is the owner's call | Block all work on the toolchain |

## 4. Architecture

```
src/
  core/        pure TypeScript: no React, no DOM, no Tauri, no mutable module state
  ui/          React components and pure UI helpers
  app/         App wiring and styles
src-tauri/     desktop shell (not created yet, see D7)
```

Data flow: UI state (root, scale, label mode, fret count, voicing) goes into pure core functions, which return positions and labels, which the SVG fretboard renders. No core function keeps state.

## 5. Core contracts (As built)

All in `src/core`, with tests next to each module (124 tests, passing on 2026-10-19).

- **`tuning.ts`**: `Tuning { name, strings: readonly number[] }` (open strings as MIDI numbers); `STANDARD_GUITAR` = `[40, 45, 50, 55, 59, 64]`.
- **`notes.ts`**: `PitchClass` (0-11); `noteName(pc, 'sharp' | 'flat')`, `parseNote(name)`, `preferredNoteName(pc)`, `pitchClassOf(n)`.
- **`fretboard.ts`**: `noteAt(string, fret, tuning?) -> { pitchClass, pitch }`; `positions(pitchClass, 12 | 24, tuning?) -> { string, fret }[]`; `MAX_FRET = 24`. Invalid string or fret throws.
- **`intervals.ts`**: `intervalName(semitones)` (P1, m2, M2, ... P8); `degreeLabel(semitones)` (1, b2, 2, ...); `degreeToSemitones(label)`.
  - **Notation change requested by owner, 2026-10-19 (after spec approval; NOT yet implemented):** interval names follow Spanish usage. Perfect intervals use **J** (justa): J1, J4, J5, J8 (replacing P). Major and minor stay **M** and **m**. Augmented intervals use the prefix **aug** (aug4, aug5) and diminished intervals the prefix **dis** (dis5, dis7). The tritone is therefore not a fixed name: it is `aug4` or `dis5` depending on its degree (`#4` vs `b5`). Because that depends on spelling, the interval name is derived from the degree label (new `intervalFromDegree`), not from the semitone count alone. Chord templates gain explicit degree labels per tone (e.g. dim7 = 1, b3, b5, bb7 so the seventh is `dis7`, aug = 1, 3, #5 so the fifth is `aug5`).
- **`scales.ts`**: `SCALES` (14 entries: the ones listed in section 2; ionian and aeolian appear as named modes and duplicate major and natural minor); `getScale(id)`; `scaleNotes(root, scale) -> string[]` (spelled); `scalePitchClasses(root, scale)`.
  - Spelling: each degree takes its own letter (F major has Bb, not A#). A numeric root uses the spelling with fewest accidentals; a string root such as `'Gb'` fixes the spelling; a double accidental falls back to simple sharp/flat names.
- **`chords.ts`**: `Voicing = ReadonlyArray<number | null>` (index 0 = lowest string; `null` muted, `0` open); `detectChord(voicing, tuning?) -> ChordCandidate[]` with `{ name, root, quality, bass, score }`, best first; `CHORD_TEMPLATES`; `voicingPitches`.
  - Templates: maj, min, dim, aug, sus2, sus4, 5, 6, m6, 7, maj7, m7, m7b5, dim7, add9, 9.
  - Scoring: base 100; slash chord (root differs from bass) -20; missing fifth -15, allowed only for chords with four or more tones. Chord roots use flat names except F#.
  - **Change requested by owner, 2026-10-19 (NOT yet implemented):** a complete-triad inversion must outrank an extended chord that omits its fifth, so `x 3 2 2 1 0` (C E A C E) lists `Am/C` first and `C6` as an alternative. Planned rule: raise the missing-fifth penalty above the slash penalty (proposed -25 vs -20), then update the pinned tests. To be applied through the implementation plan, with tests first.
  - Returns `[]` for all-muted input or fewer than two distinct pitch classes. A bare third (C-E) returns `[]`; two-note C-G returns `C5`.
  - Voicing length must equal the string count, frets must be integers 0-24; otherwise it throws.
  - **Addition requested by owner, 2026-10-19 (NOT yet implemented):** each candidate also reports its chord tones and inversion, so the UI can show intervals. For every sounding pitch class, from the bass upward: note name, degree label relative to the candidate root (`degreeLabel`, e.g. `1`, `b3`, `5`) and interval name (`intervalName`, e.g. `J1`, `m3`, `J5`; see the notation change in the `intervals.ts` entry). Inversion is derived from the bass: root position, 1st inversion (bass is the third), 2nd inversion (bass is the fifth), 3rd inversion (bass is the seventh). Example, `Am/C`: C = b3 / m3, E = 5 / J5, A = 1 / J1, 1st inversion.

## 6. UI design (proposed)

Components in `src/ui`, composed in `src/app/App.tsx`:

- **`Fretboard.tsx`** (SVG): horizontal; string 0 (low E) at the bottom. Fret numbers under the board; inlay dots at 3, 5, 7, 9, and double dots at 12 and 24 within the shown range. An open-string column to the left of the nut shows 0 / X in chord mode. Every clickable position has an `aria-label`.
- **`Controls.tsx`**: root note (12), scale (all `SCALES`, plus a "single note" option), label mode (note names / degrees / intervals), fret count (12 / 24).
- **`ChordPanel.tsx`**: best candidate large, the rest as alternatives; empty state when nothing is detected; clear button. Slash-chord format is the standard display (`Am/C`). Under the best candidate, show its inversion and a row of its tones with note name, degree and interval (e.g. `C b3 m3`, `E 5 J5`, `A 1 J1`); alternatives show the same breakdown when expanded.
- **`App.tsx`**: two tabs. "Notes & scales" highlights positions; the root is drawn differently from the other notes. "Chord detector": clicking a fret sets it for that string, clicking it again clears it; clicking the open-string column cycles open, muted, unset.
- **Pure UI helpers (tested, As built):** `geometry.ts`, `highlights.ts`, `voicingState.ts`. Their tests currently pass.
- **Styling:** one plain CSS file; no external fonts or CDNs; high contrast; native `button` and `select` for keyboard access.

## 7. Testing strategy

- Strict TDD: failing test first, then implementation.
- Core and UI helpers: plain Vitest unit tests (node environment).
- Components: a few behavior tests with Testing Library and jsdom (click toggles a note; the fret-count toggle changes rendered frets). Requires Vitest to include `.tsx` tests and a DOM environment; today `vite.config.ts` includes only `*.test.ts`, so three component test files are written but not executed.
- Manual acceptance (needs the UI running): pick D and confirm all D positions are highlighted; pick A minor pentatonic and confirm 5 notes; enter `x 3 2 0 1 0` and confirm `C`; enter `x 3 2 2 1 0` and confirm `Am/C` is first and `C6` appears as an alternative.
- Desktop build check: `tauri build` produces an installer that launches (after D7 is resolved).

## 8. Open items

1. **Toolchain:** Rust (rustup) and Visual Studio Build Tools with the "Desktop development with C++" workload must be installed by the owner before the Tauri shell can be built.
2. **Ambiguous voicing ranking (decided, not implemented):** `x 3 2 2 1 0` currently ranks `C6` (85) above `Am/C` (80), pinned by tests. Owner decided on 2026-10-19 that `Am/C` goes first and that slash-chord naming is the working format, applied as a general rule (complete inversion beats incomplete extended chord). See the scoring change in section 5.
3. **Component test setup:** the Vitest `include` pattern and DOM environment must be changed (see section 7). A previous attempt to change this was rejected at a permission prompt; the reason is unknown.
4. **No git repository:** the project is not under version control, so nothing can be committed yet. Owner to decide whether to run `git init`.
5. **Review:** an independent review of the implementation is pending.
