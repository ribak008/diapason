# Diappason: maintenance guide

For the owner and for any future Claude session that must fix, extend or upgrade the app with no chat history. Read `docs/superpowers/STATUS.md` first for the current state and open questions; this file says how to work on the code. Everything here was checked against the repository on branch `feat/desktop-app` (version 0.1.0).

## 1. Architecture in one page

Three folders under `src/`, with one hard rule: `src/core` is pure TypeScript with no React, no DOM and no module-level mutable state. Core functions take values and return values, so they are easy to test and outlive any UI.

| Folder | Holds | Depends on |
|---|---|---|
| `src/core` | music theory | nothing outside `core` |
| `src/ui` | React components and pure UI helpers (labels, geometry, Spanish text) | `core` |
| `src/app` | `App.tsx` (tabs and shared state), `styles.css`, tests that span tabs | `ui`, `core` |

Where things live (core, with the main exports):

- **Notes and spelling**: `src/core/notes.ts`: `pitchClassOf`, `noteName`, `parseNote`, `preferredNoteName`, `spellOnLetter` (spells a pitch class on a given letter, allowing double accidentals).
- **Tuning and fretboard**: `tuning.ts` (`STANDARD_GUITAR`, index 0 = lowest string) and `fretboard.ts` (`noteAt`, `positions`, `MAX_FRET = 24`).
- **Intervals and scales**: `intervals.ts` (`intervalName`, `degreeLabel`, `degreeToSemitones`, `intervalFromDegree`) and `scales.ts` (`SCALES`, `getScale`, `scaleNotes`).
- **Chord detection**: `chords.ts`: `CHORD_TEMPLATES` (16 templates), `detectChord(voicing)`, `voicingPitches`.
- **Keys**: `keys.ts`: `getKey(position, mode)`, `CIRCLE_POSITIONS`, `modeName`.
- **Harmony**: `harmony.ts`: `buildChord(rootName, quality)`, `getDegrees(position, mode)`, `explanationFor(mode)`. It also holds the table of chord ideas (`MAJOR_IDEAS`, `MINOR_IDEAS`) and the quality table `QUALITIES`, which adds `maj7#11` and `majb5` on top of the detector templates.
- **Practice and triad shapes**: `practice.ts`: `buildPrompt`, `generatePrompt`, `triadVoicing`, `triadShapes(rootPitchClass, quality, lowestString, fretCount)`, `checkAnswer`, `answerFor`, `rootNameFor`, `PracticeSettings`, `TRIAD_STRING_SETS`, `MAX_TRIAD_SPAN`. Open triads: `openTriadShapes`, `buildOpenPrompt`, `hasPlayablePrompt`, `OPEN_TRIAD_STRING_SETS`, `MAX_OPEN_TRIAD_SPAN`. A prompt carries its `layout` and `strings`.
- **Extensions (chord builder)**: `extensions.ts`: `buildExtendedChord`, `extensionWarnings`, `distinctPitchTones`.
- **Tuner**: `pitch.ts` (`detectPitch`, McLeod pitch method) and `tuner.ts` (`nextTuner`, `nearestString`, `verdict`, `STRING_HZ`; time is an argument). The wrappers are `src/ui/microphone.ts` and `src/ui/tonePlayer.ts`.

UI helpers worth knowing: `src/ui/highlights.ts` (turns chords, scales and shapes into labelled fretboard dots), `practiceText.ts`, `builderText.ts` and `keyText.ts` (Spanish text), `voicingState.ts` (chord detector input), `geometry.ts` and `tagLayout.ts` (fretboard drawing). `Fretboard.tsx` is the one SVG fretboard used by every tab.

Conventions the code relies on: core string index 0 is the lowest string while the UI shows string 1 as the thinnest; note names are letters; roots in Práctica, Tríadas and the builder are spelled by `rootNameFor` (fewest accidentals for that chord type).

## 2. How to verify the app is healthy

Run these three commands from the project folder:

```
npm test
npx tsc --noEmit
npm run build
```

A clean result today:

| Command | Clean result | Time (this machine) |
|---|---|---|
| `npm test` | `Test Files 60 passed (60)`, `Tests 1375 passed (1375)` | about 13 s |
| `npx tsc --noEmit` | no output at all | about 2 s |
| `npm run build` | type check, then `vite build` ends with "built in" and writes `dist/` (about 267 kB of JavaScript) | about 2 s |

If the test count differs from 1375 after your change, update this file, `README.md` and the status line in `docs/superpowers/STATUS.md`. Vitest may print a hint about `isolate: false`; it is only a speed suggestion, ignore it.

## 3. Recipes

Always start with a failing test, make it pass, then run the three commands from section 2. One conventional commit per logical step.

### Add a chord quality

There are two separate lists; decide which one you need.

**A. A quality for the key-explorer ideas or builder (not for detection):**

1. Add an entry to `QUALITIES` in `src/core/harmony.ts` with `symbol`, `intervals` (semitones) and `degrees` (labels such as `'b3'`). Follow `majb5` or `maj7#11`.
2. Add tests in `src/core/harmony.test.ts` (tones, spelling, name).
3. If it is used in an idea, add an `IdeaSpec` row (next recipe).

**B. A quality the chord detector must recognise:**

1. Add a template to `CHORD_TEMPLATES` in `src/core/chords.ts`.
2. Update the test `leaves chord detection untouched` in `src/core/harmony.test.ts` (it pins `CHORD_TEMPLATES` to length 16).
3. Add detection tests in `src/core/chords.test.ts` and check that ranking tests (such as `Am/C` before `C6`) still pass.

**C. A new Práctica / Tríadas / builder base type** (a fifth item becomes a sixth):

1. Add the id to `PracticeQuality` and `PRACTICE_QUALITIES` in `src/core/practice.ts`, and make sure `QUALITIES` in `harmony.ts` knows it (a triad of three tones).
2. Add its Spanish name to `QUALITY_NAMES` in `src/ui/practiceText.ts`, and a bass description to `BASS_DESCRIPTIONS` in the same file if it has a new fifth or third.
3. Add its row to `BASE_SUFFIX` in `src/core/extensions.ts` (TypeScript will refuse to compile until you do), and decide whether it belongs in `MAJOR_THIRD_QUALITIES`.
4. Expect the pinned numbers in section 5 to change; update them deliberately.
5. Update `src/core/extensions.test.ts` (sweep and `DOCUMENTED_OVERLAPS`), `src/core/practice.test.ts` and the UI tests that count options.

### Add a harmony idea in a key

1. Add an `IdeaSpec` row to `MAJOR_IDEAS` or `MINOR_IDEAS` in `src/core/harmony.ts`: `id`, `degree` (1-7), `rootShift` (-1, 0, 1), `quality`, `label`, `why`, `tendsTo`. The Spanish `why` text follows the pattern of the existing rows.
2. Update the idea counts in `src/app/spanish.test.tsx` (23 for major, 17 for minor, in three tests) so the new idea is scanned for English words.
3. Add or update tests in `src/core/harmony.test.ts` (tones and names for a few keys, the double-sharp fallback in F# major and D# minor) and `src/ui/KeyExplorer.test.tsx`.
4. Add the open question to `docs/superpowers/STATUS.md` section 9 if the wording needs the owner's check.

### Add a string set or a practice setting

On a six-string guitar there are exactly four sets of three adjacent strings (6-5-4, 5-4-3, 4-3-2, 3-2-1), so `TRIAD_STRING_SETS = [0, 1, 2, 3]` is complete for closed triads. Open triads use the eight sets that skip one string (`OPEN_TRIAD_STRING_SETS`); sets that skip two or more were left out by the spec. A new tuning with more strings would need work in `tuning.ts` and the string-count assumptions in `practice.ts`.

For a new practice setting (for example a fret range):

1. Add the field to `PracticeSettings` and `DEFAULT_SETTINGS` in `src/core/practice.ts`.
2. Use it in both paths of `generatePrompt` (`generateClosedPrompt` and `generateOpenPrompt`), make `hasPlayablePrompt` agree, and keep the error for an empty setting.
3. Add the control to `src/ui/PracticePanel.tsx` (copy the "Grupo de cuerdas" checkbox group), with its Spanish label in `src/ui/practiceText.ts`. Settings must never be empty and apply to the next prompt.
4. Test in `src/core/practice.test.ts` (including constant random sources, which must never return an unplayable prompt) and `src/ui/PracticePanel.test.tsx`.

### Add a new tab

1. In `src/app/App.tsx` add the id to the `Tab` union (`'notes' | 'chords' | 'key' | 'practice' | 'triads' | 'builder'`).
2. Add a `<button role="tab" aria-selected=...>` to the tablist, with the Spanish tab name.
3. Decide the shared controls: show `LabelModeControl` by adding the tab to the condition that currently lists `key`, `practice`, `triads` and `builder`; the fret-count control is always shown.
4. Render the new component under the controls: `{tab === 'x' && <NewTab labelMode={mode} fretCount={fretCount} />}`.
5. Create the component in `src/ui/` with its test file (start it with `// @vitest-environment jsdom`).
6. Add an `App` test like those in `src/app/App.test.tsx` ("adds ... as the seventh tab, after ...", "leaves the other tabs as they were").
7. Extend the Spanish guard in `src/app/spanish.test.tsx`: render the new tab and call `expectNoEnglish`.
8. Update the tab list in `README.md` and `docs/superpowers/STATUS.md`.

### Change or add Spanish copy

1. Find the text: UI components in `src/ui/*.tsx`, helpers in `practiceText.ts`, `builderText.ts`, `keyText.ts`, idea reasons and key explanations in `src/core/harmony.ts`, key names in `src/core/keys.ts`.
2. Write neutral Spanish in the tú form ("Haz clic", "Prueba con 24 trastes"); never voseo (no "hacé", "probá", "vos"). The tests do not check voseo, so check it yourself.
3. Keep the owner's words: "diapasón" for the fretboard, "cuerda" for a string, "traste" for a fret.
4. Run `npm test`. The guard `src/app/spanish.test.tsx` fails when a whole English word from its list appears in visible text or an `aria-label`. If a new Spanish word legitimately collides with the list, change the word if you can; edit the `ENGLISH` regular expression only with care.
5. The guard does not scan `title`, `alt` or `placeholder` attributes. Keep those in Spanish by hand.
6. Tests that compare exact text must change together with the copy. Do not use bulk `sed` on test files; it has broken files before.

### Change the default fret count

1. In `src/app/App.tsx` change `useState<12 | 24>(12)`.
2. Update the tests that assume 12: the "defaults to 12 frets" test in `src/app/App.test.tsx` and any test that counts `.fret-number` after the first render.
3. `FretCountControl` in `src/ui/Controls.tsx` only offers 12 and 24. Other counts need the `12 | 24` type changed in `App.tsx`, `Controls.tsx`, `Fretboard.tsx`, `src/core/practice.ts` (`triadShapes`, `checkAnswer`) and every component prop, plus `MAX_FRET` in `src/core/fretboard.ts`.

## 4. How the app checks itself (reading a failure)

Many tests sweep every case instead of sampling. A failure usually names the exact root, quality and string. Read it, work out whether the code or the expectation is wrong, and only then change either. See section 5 before touching any number.

## 5. Pinned numbers

These tests fail when a rule changes. If the change is intended (you changed a rule on purpose and have checked the new numbers make musical sense), update the number in the same commit and explain it in the commit message and in the plan or STATUS. If you did not mean to change the rule, the failure is a bug; never edit the number to silence it.

| What is pinned | File | Current value |
|---|---|---|
| Playable practice prompts (frets 0-11, 6 strings, 5 types, 3 inversions = 1080 candidates) | `src/core/practice.test.ts` | 623 (several tests: voicing check, string-set tally, prompt list) |
| Playable prompts per quality as root / first / second | `src/core/practice.test.ts` | maj 38/45/45, min 38/47/41, dim 34/43/41, aug 42/46/45, majb5 34/41/43 |
| Playable prompts per string set (6-5-4, 5-4-3, 4-3-2, 3-2-1) | `src/core/practice.test.ts` | 152, 152, 160, 159 |
| `triadVoicing` fingerprint: FNV-1a hash of the voicing of all 1080 candidates (pins tie-breaks) | `src/core/practice.test.ts` | `d7691719` |
| Triad shape tally over 720 combinations (12 and 24 frets) | `src/core/practice.test.ts` | missing12 58, missing24 0, repeated12 2, repeated24 662 |
| Accepted click answers | `src/core/practice.test.ts` | accepted12 625, accepted24 1248, moreThanOne12 2, moreThanOne24 623 |
| Chord ideas (swept for English words) | `src/app/spanish.test.tsx` | 23 in major keys, 17 in natural minor keys (40 total) |
| Chord detector templates | `src/core/harmony.test.ts` | 16 |
| Chord builder sweep | `src/core/extensions.test.ts` | 8640 chords, 2448 with a double accidental, 144 distinct names per root and quality, plus `DOCUMENTED_OVERLAPS` (repeated pitch classes per quality) |
| Fretboard drawing | `src/ui/Fretboard.test.tsx`, `src/app/App.test.tsx` | 12 or 24 `.fret-number` elements |

`docs/superpowers/STATUS.md` also quotes "41 of the 664 shapes on 12 frets are never a Práctica answer"; no test pins that figure.

To update one deliberately:

1. Change the rule in the code.
2. Run the test and read the new value in the failure message.
3. Check that the new value is explained by your change (for example 649 instead of 623 if open strings stop counting toward the span), not by an accident.
4. Edit the expected value, the test title and any comment next to it.
5. Update STATUS.md and this table.

## 6. Upgrading dependencies

Do one dependency family at a time, and commit each upgrade separately (`chore: upgrade vite to ...`). Families:

1. **Vite** (`vite`, `@vitejs/plugin-react`)
2. **React** (`react`, `react-dom`, `@types/react`, `@types/react-dom`)
3. **Vitest** (`vitest`)
4. **TypeScript** (`typescript`)
5. **Testing Library** (`@testing-library/react`, `@testing-library/dom`)
6. **jsdom** (`jsdom`)

For each family:

```
npm install <package>@latest          # or a specific version
npm test
npx tsc --noEmit
npm run build
npm run dev                           # open the app and click through all ten tabs
```

If anything fails, revert (`git checkout -- package.json package-lock.json` then `npm install`) and read the release notes before trying again.

What typically breaks:

- **jsdom environments**: component tests opt in with the first line `// @vitest-environment jsdom` (the default environment in `vite.config.ts` is `node`). A Vitest or jsdom upgrade that changes how that docblock or the environment is loaded makes every `.test.tsx` fail with "document is not defined". Fix the docblock or config, not the tests.
- **Strict TypeScript**: `strict` plus `noUncheckedIndexedAccess`, `noUnusedLocals` and `noUnusedParameters` are on. A new TypeScript or `@types/react` version tends to add errors in array indexing (`arr[i]` is `T | undefined`); the code uses `as number` / `as string` casts or guards where the value is known. Do not turn the flags off.
- **Testing Library with React**: `@testing-library/react` needs a matching `react` and `@testing-library/dom`. Upgrade them together.
- **Vite plugin versions**: `@vitejs/plugin-react` must support the installed Vite major.

## 7. Known gotchas

- Git prints "LF will be replaced by CRLF" warnings on Windows. They are harmless.
- Port 5173 may be held by another process; Vite then prints a different port. Use that one, and stop only the processes you started.
- Spelling is letter-faithful. A 9th is a second above the root letter, so `Bbb` or `C##` can appear. Do not "simplify" them to enharmonic names; tests pin this. When a raised root would need a double accidental in an idea, `shiftName` falls back to a plain name (F# major shows `Gdim7`).
- Root spelling in Práctica, Tríadas and the builder uses the fewest accidentals for the chord type (`rootNameFor`), so the same pitch class can be `Db` for major and `C#` for minor.
- `distinctPitchTones` (in `extensions.ts`) keeps one tone per pitch class so the fretboard draws one dot per position; the tone list still shows every tone.
- A plain-object lookup such as `QUALITIES[id]` accepts inherited keys like `constructor`; keep ids typed.
- The tuner's reference tone must not reuse `pluckSamples`: it rounds the period to whole samples, which puts string 1 about 10 cents flat at 48 kHz (by calculation).
- To try the tuner without a guitar, start Chromium with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=<file.wav>`. The headless shell reports a refused permission as `NotSupportedError`; use the full browser to see the "blocked" message.
- Scratch scripts for checks go in the session scratchpad or a temp folder, never inside the project.
- `VIDEOS/` (the owner's course videos), `.superpowers/` (local ledgers), `node_modules` and `dist` are gitignored. Never commit `VIDEOS/` or `*.mp4`.
- Do not use bulk `sed` rewrites on test files.
- `src-tauri/target/` (Rust build output) is 1.2 GB after a release build and 3.3 GB once `tauri dev` has also run; it is git-ignored and Vite does not watch it. `cargo clean --manifest-path src-tauri/Cargo.toml` empties it (the next build then takes a few minutes again).
- The desktop dev window needs port 1420 free (`--strictPort`); if it is busy, `npm run desktop:dev` stops with an error instead of choosing another port. The web dev server (`npm run dev`) keeps using 5173.

## 8. The development process used

Every feature followed the same flow (the Superpowers method):

1. **Brainstorm** one question at a time with the owner.
2. **Spec** in `docs/superpowers/specs/YYYY-MM-DD-name-design.md` (purpose, decisions, scope, core contracts, UI, Spanish copy, testing, open items).
3. **Owner approval** of the spec.
4. **Plan** in `docs/superpowers/plans/YYYY-MM-DD-name.md`: numbered tasks with the exact code and tests, then owner approval.
5. **Execution**, one task at a time: a fresh implementer (strict TDD, one conventional commit per task), then a fresh reviewer for that task, fix rounds if needed.
6. **Whole-branch review** by the most capable model, one fix wave, a scoped re-review.
7. **Finishing**: merge, PR or keep the branch.

Rules that came with it:

- Commits are conventional (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) and carry no AI attribution and no `Co-Authored-By` line.
- Each plan ends with a Progress log (task commits, review findings, rulings, owner questions, deferred minors). That log is the record; local scratch ledgers in `.superpowers/sdd/` are not in git.
- Deferred minor items and owner questions are numbered in `docs/superpowers/STATUS.md` (section 8.C and section 9). Keep numbering stable: add new questions at the end.
- New work starts with a spec, not with code.
- The assistant verifies claims itself (suite, `tsc`, diffs) before reporting done.

## 9. How to release a version

The project has no tags yet and `main` still holds only the first scaffold, the early core and the first design spec and plan (tip `ce38d5b`, before any tab existed); the first release also means merging the branch stack. Replace `X.Y.Z` below.

1. Make sure `npm test`, `npx tsc --noEmit` and `npm run build` are clean.
2. In `CHANGELOG.md` move the finished items from `## [Unreleased]` to a new `## [X.Y.Z] - YYYY-MM-DD` section.
3. Set `"version": "X.Y.Z"` in `package.json` (and the matching two fields in `package-lock.json`: run `npm install` to refresh it) and the same `version` in `src-tauri/Cargo.toml`. The desktop config reads the version from `package.json`; the test `src/app/desktop.test.ts` fails if `Cargo.toml` does not match. Then run `npm run desktop:build` (it refreshes `src-tauri/Cargo.lock`) and commit the lockfile with the release.
4. Commit: `chore: release X.Y.Z`.
5. Merge into `main`. Because the branches are stacked, merging the top branch brings everything:

```
git switch main
git merge --no-ff feat/rename-diappason
```

6. Tag and push:

```
git tag -a vX.Y.Z -m "Diappason X.Y.Z"
git push origin main --tags
```

To roll back:

- Undo one change: `git revert <commit>` (keeps history; safe after pushing).
- Look at an old version: `git checkout vX.Y.Z` (detached; run `git switch -` to come back).
- Make `main` return to an old version: `git revert` the merge (`git revert -m 1 <merge-commit>`), rather than rewriting history.

## 10. The desktop app (Tauri 2)

The original design (`docs/superpowers/specs/2026-10-19-diapason-design.md`, decisions D1 and D7) chose Tauri with the same React + TypeScript front end. It is built on `feat/desktop-app` (spec `2026-10-20-desktop-app-design.md`, plan `2026-10-20-desktop-app.md`). The shell is a window that loads the production build (`dist/`); `src/core`, `src/ui` and `src/app` do not know it exists.

What is where:

| Path | What it is |
|---|---|
| `src-tauri/tauri.conf.json` | product name `Diappason`, identifier `com.diappason.desktop`, version read from `../package.json`, window (1280 x 800, minimum 900 x 600), CSP, bundle target `nsis`, per-user install, publisher `Diappason`, installer language Spanish |
| `src-tauri/src/main.rs`, `src/lib.rs` | the minimal shell: `tauri::Builder::default().run(generate_context!())` |
| `src-tauri/capabilities/default.json` | permissions of the main window: `core:default` only |
| `src-tauri/icons/` | generated icon set (committed; the build needs `icon.ico`) |
| `src-tauri/Cargo.toml`, `Cargo.lock` | Rust package `diappason` (library `diappason_lib`); the lockfile is committed |
| `design/icon.svg` | the single source of the icon |
| `src/app/desktop.test.ts`, `desktopIcons.test.ts` | keep the version, names, bundle target, port, CSP and icon files consistent |

Prerequisites (installed on the owner's machine on 2026-10-20): Rust stable for MSVC (`stable-x86_64-pc-windows-msvc`, 1.99.1), Visual Studio Build Tools 17.14 with the "Desktop development with C++" workload, Node 24, and WebView2 (part of Windows 11). In the Bash tool Rust is not on the PATH: run `export PATH="$PATH:<project-root>/.cargo/bin"` first.

Commands:

```
npm run desktop:dev     # opens the desktop window on the Vite dev server (port 1420, fixed)
npm run desktop:build   # runs `npm run build`, compiles Rust, writes the installer
npm run tauri -- info   # prints the detected toolchain, useful when a build fails
```

- **Installer:** `src-tauri/target/release/bundle/nsis/Diappason_0.3.0_x64-setup.exe` (the name follows the version). The unpacked program is `src-tauri/target/release/diappason.exe`. Run the installer by hand; it installs for the current user only (no administrator rights), and uninstalling is from Windows "Installed apps". Close Diappason before reinstalling or uninstalling: the Spanish installer text has an upstream bug that would show a literal `{{product_name}}` when the app is running. In the uninstall dialog, the "delete app data" checkbox removes `%LOCALAPPDATA%\com.diappason.desktop`.
- **First build:** about 1.5 to 2 minutes on this machine (cold Rust cache; 1 min 37 s for the whole `desktop:build` command), larger on slower ones; it downloads NSIS once and needs network access. Later builds only recompile what changed.
- **Unsigned:** Windows SmartScreen shows "Windows protegió su PC" the first time. Choose "Más información" and then "Ejecutar de todas formas". Code signing is out of scope. Windows Defender or another antivirus tool may quarantine an unsigned installer; restore it from Protection history, or rebuild.
- **Bump the version:** change `version` in `package.json` and in `src-tauri/Cargo.toml` (see section 9); `tauri.conf.json` follows `package.json` by itself. The installer file name changes with it.
- **Replace the icon:** edit or replace `design/icon.svg` (1024 x 1024), run `npx tauri icon design/icon.svg` (with the Rust PATH), delete the generated `src-tauri/icons/android` and `src-tauri/icons/ios` folders (they are git-ignored anyway), look at `src-tauri/icons/32x32.png`, run `npm test` and commit. A PNG of at least 1024 x 1024 also works as the source.
- **The identifier** is `com.diappason.desktop` (the owner chose it on 2026-10-20, before the first install, which also removed Tauri's `.app` warning). It only names the app-data folders under `%APPDATA%` and `%LOCALAPPDATA%` (WebView2 data). The NSIS install folder (`%LOCALAPPDATA%\Diappason`) and the uninstall registry key are keyed by `productName`, so changing the identifier later still upgrades an installed copy in place and only leaves the old WebView data behind (the app stores nothing today).
- **Content security policy:** `default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'`. The app makes no network calls. If a future feature needs more, change the policy in `tauri.conf.json` and the test that pins it together.
- **Checking a build without installing:** launch `diappason.exe`, read the window title with `Get-Process diappason | Select-Object MainWindowTitle`, and stop it. The scripts used for the first check are described in Task 3 of the plan.
- **Warning at build time:** none expected. The old identifier `com.diappason.app` made Tauri warn that it ends with `.app` (a macOS-only warning); `com.diappason.desktop` removed it.

Not built (out of scope in the spec): auto-update, code signing, macOS and Linux builds, Microsoft Store, system tray, native menus, file access, saved progress.

## 11. Index of specs and plans

Specs in `docs/superpowers/specs/`:

| File | Decision it records |
|---|---|
| `2026-10-19-diapason-design.md` | Original design: Tauri + React + TypeScript + Vite; pure core; one fret per string; horizontal fretboard; web first, Tauri later. |
| `2026-10-19-key-explorer-design.md` | Third tab with a circle of fifths; the fretboard shows the key's seven notes; minor keys are natural minor. |
| `2026-10-19-key-harmony-design.md` | Degree table and chord ideas for major and minor keys; reasons are hand-written rules of thumb; ideas separate from detector templates. |
| `2026-10-19-spanish-ui-design.md` | Whole interface in neutral Spanish (tú); letters for notes; no translation framework. |
| `2026-10-19-more-ideas-design.md` | Nine more augmented and diminished ideas, reusing the existing idea mechanism. |
| `2026-10-19-practice-design.md` | Práctica tab; string 1 is the thinnest; the prompt string and note are the chord root; triads plus `majb5`; root fret 0-11. |
| `2026-10-19-practice-triad-marking-design.md` | The answer marks one closed triad on adjacent strings with a pink ring; triad span capped at 5 frets; unplayable prompts are not generated. |
| `2026-10-20-triad-explorer-design.md` | "Tríadas" tab: three inversions drawn together with outlines and text tags, sharing one enumeration with Práctica. |
| `2026-10-20-chord-builder-design.md` | "Constructor de acordes": a free chord with 7th, 9th, 11th and 13th switches; letter-faithful spelling; one warning. |
| `2026-10-20-practice-clicks-design.md` | Práctica stays triads-only; string-set filter; answers by clicking and "Comprobar"; first check scores. |
| `2026-10-20-desktop-app-design.md` | Tauri 2 shell inside this repository; per-user unsigned NSIS installer; fixed dev port 1420; icon designed as an SVG; web code unchanged. |
| `2026-12-30-open-triads-design.md` | Open triads in "Tríadas" and "Marcar tríadas": eight string sets, a reach of 6 frets, closed-only by default. |
| `2026-12-30-tuner-design.md` | "Afinador" tab: standard tuning only, own pitch detection, 3-cent margin, a steady reference tone, nothing recorded. |

Plans in `docs/superpowers/plans/` (each ends with a Progress log):

| File | What it records |
|---|---|
| `2026-10-19-diapason-ui-and-chord-tones.md` | Scaffold, fretboard, chord detector with tones, notes and scales tab. |
| `2026-10-19-key-explorer.md` | Circle of fifths and key panel. |
| `2026-10-19-key-harmony.md` | Degrees, chord builder for ideas, spelling fixes, harmony section. |
| `2026-10-19-spanish-ui.md` | Translating the interface and adding the English-word guard test. |
| `2026-10-19-practice.md` | Practice core and screen, guitarist string numbering, `majb5`. |
| `2026-10-19-practice-triad-marking.md` | Triad voicing, pink ring, legend, default 12 frets. |
| `2026-10-20-triad-explorer.md` | `triadShapes`, outlined tags and the Tríadas tab. |
| `2026-10-20-aug-dim-ideas.md` | Implementation of the nine augmented and diminished ideas (spec is `more-ideas`). |
| `2026-10-20-chord-builder.md` | `extensions.ts`, the builder component and tab. |
| `2026-10-20-desktop-app.md` | Tauri scaffold, configuration test, icon, first build and launch check, documentation. |
| `2026-10-20-practice-clicks.md` | String sets, `checkAnswer` and the clickable answer. |
| `2026-12-31-open-triads.md` | `openTriadShapes`, prompts with a layout, and both screens. |
| `2026-12-30-tuner.md` | Pitch detection, tuner logic, microphone and tone wrappers, the tuner tab, review findings. |
