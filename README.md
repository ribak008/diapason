# Diappason

Diappason is a personal study app for guitar. It draws a horizontal fretboard and uses it to teach notes, scales and intervals, name chords you play, explore the harmony of a key, practise closed triads on adjacent strings, recognize triads by sight and by ear, practise smooth voice leading across a progression, and build chords with extensions. It is a web app (Vite + React + TypeScript) that runs in the browser and also ships as a Windows desktop app (a Tauri 2 shell in `src-tauri/` with a per-user NSIS installer). The interface is in Spanish; code and documentation are in English. The app was renamed from Diapason on 2026-10-20; the folder and the GitHub repository (`ribak008/diapason`) keep the old name.

## Navigation and the ten tabs

A sidebar on the left groups the ten tabs under "Explorar", "Practicar" and "Herramientas", each with a small icon. Its foot holds the shared settings "Etiquetas" (note names, degrees or intervals) and "Trastes" (12 or 24), shown only on the tabs they apply to. Below 1000 px wide the sidebar narrows to about 180 px and keeps every name.

### Explorar

- **Notas y escalas**: pick a root and a scale (or a single note) and see every position on the fretboard, labelled as note names, degrees or intervals.
- **Tonalidad**: a clickable circle of fifths (24 keys) with the key signature, the degree table, diatonic triads and sevenths, 40 chord ideas (23 in major keys, 17 in natural minor keys) and an explanation of IV and V.
- **Tríadas**: a reference screen that shows the three inversions of a closed or open triad on a chosen string set, with an outline and a text tag for each (the root position tag has a gold star).
- **Constructor de acordes**: build a free chord (root, base type, 7th, 9th, 11th, 13th) and see its name, its notes with degree and interval, a warning for the natural 11th over a major third, and every position on the fretboard.
- **Detector de acordes**: click one fret per string (or mark open and muted strings) and the app names the chord, including inversions and slash chords such as `Am/C`.

### Practicar

- **Marcar tríadas**: a random prompt such as "Cuerda 5 (A), nota D" for a closed triad; you click the three notes on the fretboard and press "Comprobar". You can limit the chord types, inversions and string sets.
- **Reconocer tríadas**: the opposite of Marcar tríadas. A closed triad is shown, played, or both, and you name its quality and inversion; "Comprobar" reveals the answer on the fretboard. The score counts answers where both parts are right.
- **Intervalos**: ear and name training with no fretboard; a random start note and ascending interval are shown and played (Web Audio), with "Repetir" and "Siguiente", plus an optional countdown that moves to the next interval by itself.
- **Conducción de voces**: a random progression (for example I–IV–V–I) is shown with a string set and the first chord's inversion; you mark each chord as a closed triad on three adjacent strings so every voice moves as little as possible. "Comprobar progresión" tells you which changes were the closest, shows the moves on the fretboard and plays your progression and the recommended one (plucked-string sound). "Repetir progresión", "Siguiente" and a "Grupo de cuerdas" setting are included.

### Herramientas

- **Afinador**: a tuner for standard tuning (A = 440 Hz). After "Activar micrófono" you play an open string; the app names it and says whether to tighten or loosen the peg, with a needle in cents. "Oír tono" plays a reference tone for each string, and "Entrada" chooses the microphone or audio interface. The sound is analysed on the computer and is never recorded or sent.

### Keyboard shortcuts

The four practice tabs share a header, a prompt card and an action row; "Marcar tríadas", "Reconocer tríadas" and "Conducción de voces" add a score, a streak and a feedback banner ("Intervalos" has a title-only header). They share these shortcuts. They are ignored while you type in a field.

- **Reconocer tríadas**: `1`–`5` choose the quality, `Q` `W` `E` choose the inversion, `Enter` checks, `→` goes to the next triad after checking, `Space` plays it again.
- **Marcar tríadas**: `Enter` checks, `→` goes to the next prompt.
- **Conducción de voces**: `Enter` checks the progression, `→` goes to the next one.
- **Intervalos**: `→` goes to the next interval, `Space` repeats it.

## Quick start

```
npm install
npm run dev          # Vite dev server; if port 5173 is busy, Vite prints another port
npm test             # vitest run
npx tsc --noEmit     # type check
npm run build        # type check, then production build into dist/
npm run desktop:dev  # desktop window on the dev server (port 1420); needs Rust
npm run desktop:build  # Windows installer in src-tauri/target/release/bundle/nsis/
```

Expected today: `npm test` reports 60 test files and 1375 tests passing; `tsc` prints nothing; the build succeeds.

The desktop commands need Rust (rustup, stable MSVC toolchain) and the Visual Studio Build Tools with the "Desktop development with C++" workload. The first `desktop:build` takes a few minutes and writes about 1.2 GB into `src-tauri/target/` (ignored by git). The installer is unsigned, so Windows SmartScreen asks for confirmation the first time. See `docs/MAINTENANCE.md`, section 10.

## Tech stack

Versions are the ranges in `package.json` (the exact installed versions are in `package-lock.json`).

| Part | Package | Version |
|---|---|---|
| UI | `react`, `react-dom` | ^19.3.1 |
| Language | `typescript` | ^7.0.2 |
| Bundler / dev server | `vite` | ^8.3.4 |
| React plugin | `@vitejs/plugin-react` | ^6.1.2 |
| Tests | `vitest` | ^5.0.5 |
| Component tests | `@testing-library/react` | ^16.3.3 |
| Component tests | `@testing-library/dom` | ^10.4.2 |
| DOM for tests | `jsdom` | ^30.1.3 |
| Types | `@types/react`, `@types/react-dom` | ^19.3.0 |
| Desktop shell | `@tauri-apps/cli` (dev dependency); Rust crates `tauri`, `tauri-build` | ^2.12.3; 2 |

TypeScript runs in strict mode with `noUncheckedIndexedAccess`, `noUnusedLocals` and `noUnusedParameters`.

## Project layout

```
src/core/   pure TypeScript music theory (no React, no DOM): notes, tuning, fretboard, intervals,
            scales, chords, keys, harmony, practice, extensions
src/ui/     React components and pure UI helpers (highlights, geometry, Spanish text helpers)
src/app/    App.tsx (app shell and shared state), Sidebar.tsx (grouped navigation), styles.css, tests that span several tabs
docs/       MAINTENANCE.md and docs/superpowers/ (specs, plans, STATUS.md)
src-tauri/  Tauri 2 desktop shell: configuration, minimal Rust, generated icons
design/     icon.svg, the source of the app icon
```

Tests sit next to the file they test (`foo.ts` and `foo.test.ts`). Tests that need a DOM start with the line `// @vitest-environment jsdom`; the default test environment is `node`.

## Key conventions

- Note names are letters (`C`, `F#`, `Am/C`), never solfège. There is no language switch.
- String numbering in the UI and in prompts: string 1 is the thinnest (high E), string 6 the thickest. In code (`src/core`), string index 0 is the lowest string; only the displayed number is flipped.
- Interval notation: `J` (perfect), `M`, `m`, `aug`, `dis`.
- The fretboard is horizontal, nut on the left, highest string on top. The default is 12 frets; 24 is selectable.
- Spelling is letter-faithful: a 9th is a second above the root letter, so double accidentals (`Bbb`, `C##`) can appear.
- The interface is neutral Spanish in the tú form (never voseo). Code, identifiers, comments, test titles, commit messages and documents are English.
- Interface text lives in the `src/ui` components and helpers; ids and types stay English and the UI maps them to Spanish labels.
- `src/core` stays pure: no React, no DOM, no module state.
- Commits use conventional commits (`feat:`, `fix:`, `docs:`, `test:`) with no AI attribution.
- Scratch scripts never go inside the project, and the `VIDEOS/` folder is never committed.

## Documentation

- `docs/superpowers/STATUS.md`: the single handoff document (current state, decisions, pending work, open questions for the owner). Read it first.
- `docs/MAINTENANCE.md`: how to verify, extend, upgrade and release the app.
- `docs/superpowers/specs/` and `docs/superpowers/plans/`: one design spec and one implementation plan per feature. Each plan ends with a Progress log.
- `CHANGELOG.md`: what changed in each version.

## Current status

Version 0.3.0 is the latest release (tag `v0.3.0`). `main` adds the ninth tab, "Reconocer tríadas", and the visual redesign; both are unreleased. The owner has tried the app in a browser and the Intervalos tab works; the remaining acceptance questions are still open (see `docs/superpowers/STATUS.md` section 9). See `docs/superpowers/STATUS.md` (sections 8 and 9) and `CHANGELOG.md`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
