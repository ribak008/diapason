# Diappason: status and handoff

Written: 2026-10-19; updated 2026-12-30 on `main`. `v0.1.0` and `v0.2.0` were released on 2026-10-20; `v0.3.0` (the "Conducción de voces" tab, per-string result lines, lightning-bolt fret markers) was released on 2026-11-10.
Purpose: let a fresh session (or the owner) continue without any chat history. Read this first, then the spec and plan of whatever you work on.

Documentation map: [README.md](../../README.md) (what the app is, quick start, conventions), [CHANGELOG.md](../../CHANGELOG.md) (what changed per version) and [docs/MAINTENANCE.md](../MAINTENANCE.md) (how to verify, extend, upgrade and release).

## Where we stopped (2026-12-30)

Everything built so far is recorded in this file, in `CHANGELOG.md` and in the plans' Progress logs. To resume without chat history:

- `main` on GitHub holds everything: `v0.3.0`, the ninth tab "Reconocer tríadas" and the whole visual redesign (foundation, practice screens, fretboard). The tenth tab, "Afinador", was merged on 2026-12-30, and open triads on 2026-12-31. Test baseline: 60 files, 1375 tests. All of it after `v0.3.0` is unreleased (no new tag or version bump). Redesign spec: `docs/superpowers/specs/2026-11-14-visual-redesign-design.md`; its "Inicio" screen waits for saved progress (B.4).
- The repository is public under the MIT license. Its git history was rewritten in December 2026, so commit hashes quoted in this file and in older specs and plans may not exist any more: find those commits by their subject.
- The installer `Diappason_0.3.0_x64-setup.exe` (2.11 MiB) was rebuilt from `main` with the whole visual redesign on 2026-11-14; it was not launched by an agent. The two earlier 0.3.0 builds are kept next to it as `Diappason_0.3.0_x64-setup.2026-11-10.bak.exe` and `Diappason_0.3.0_x64-setup.2026-11-13.bak.exe` (safe to delete once the new one works).
- Next steps, in order: (0) the owner installs the rebuilt installer and decides "¿Qué tríada es?" vs "¿Qué acorde es?" (see the plan's Progress log); (1) the owner tries "Conducción de voces" (A.13: listen to the plucked sound), finishes the acceptance checks (A.11, A.12) and answers the open questions (section 9); (2) saved progress in Práctica (B.4); (3) optional hardening listed in the desktop plan's Deferred minors (for example the CSP `style-src`).
- Pushing to `origin`, merging into `main` and creating tags need the owner's explicit permission each time (the auto-mode classifier blocked them once until the owner said yes).
- Rules for the next session: Superpowers flow (one question at a time, spec, approval, plan, subagent-driven execution), neutral Spanish with tú in the UI and in chat (never voseo), code and docs in English, no AI attribution in commits.

## 1. What Diappason is

A personal (not distributed) study app for guitar: fretboard notes, scales and intervals, chord detection, the circle of fifths with key harmony, and a practice module. Owner: studies guitar with a video course (triads on adjacent strings and their inversions). Stack: Vite + React + TypeScript + Vitest; a Windows desktop shell (Tauri 2, in `src-tauri/`, with a per-user NSIS installer) is built on `feat/desktop-app`; see `docs/MAINTENANCE.md` section 10. The interface is in neutral Spanish; code, identifiers, comments, test titles, commit messages and these docs are in English.

Repository: GitHub `ribak008/diapason` (public).

The app was renamed to Diappason on 2026-10-20; the folder and the GitHub repository keep the old name.

## 2. How to run and verify

```
npm run dev       # Vite dev server; if 5173 is busy (another process holds it) Vite prints another port
npm test          # vitest run (jsdom tests opt in with a docblock)
npx tsc --noEmit
npm run build
npm run desktop:dev     # desktop window on the dev server (port 1420; needs Rust on the PATH)
npm run desktop:build   # Windows installer: src-tauri/target/release/bundle/nsis/Diappason_0.3.0_x64-setup.exe
```

Current state on `main` (2026-12-30): 60 test files, 1375 tests pass; type check clean; build ok. The owner has tried the app in a browser (Práctica and Tríadas confirmed working); agents cannot look at it, and the acceptance questions in section 9 are still open.

## 3. The branch stack (all merged to `main` in `v0.1.0`)

Before the `v0.1.0` release `main` held only the Vite scaffold, the early core and the first design spec and plan (`ce38d5b`); the stack below was merged into it by fast-forward on 2026-10-20, so `main` now equals the top branch. Each branch below was built on the previous one, and every one is pushed to `origin`. Branch names are kept for history; new work starts from `main`.

| Order | Branch | Tip when written | What it adds | Tests |
|---|---|---|---|---|
| 1 | `feat/ui-and-chord-tones` | `bbcfaeb` | Vite scaffold, music-theory core (notes, tuning, fretboard, intervals, scales, chords), fretboard SVG, chord detector with tones/inversions, notes & scales tab, interval notation J/M/m/aug/dis | 13 files / 210 |
| 2 | `feat/key-explorer` | `25aa9b6` | Circle of fifths (24 keys), key info panel, third tab "Explorador de tonalidad" | 18 / 318 |
| 3 | `feat/key-harmony` | `9eee45a` | Degree table, diatonic triads and sevenths, 31 chord ideas, chord drawn on the fretboard, IV/V explanation, letter-faithful spelling with double accidentals | 20 / 401 |
| 4 | `feat/spanish-ui` | `c69aa30` | Whole interface in Spanish, plural-aware wording, `lang="es"`, no-English guard test | 22 / 504 |
| 5 | `feat/more-ideas` | `20423de` | **Spec only** (9 more augmented/diminished ideas); implemented later on `feat/aug-dim-ideas` (row 9) | (no code) |
| 6 | `feat/practice` | `fe67f6c` | Guitarist string numbering, practice core and screen, fourth tab "Práctica", `majb5` chord quality | 25 / 599 |
| 7 | `feat/practice-triad-marking` | `859c035` | Práctica answer marks, with a pink ring, the one closed triad on three adjacent strings that matches the prompt, plus a legend line; prompts with no such triad are no longer generated; default fret count is now 12 | 25 / 650 |
| 8 | `feat/triad-explorer` | `a54452b` | Tríadas tab: pick a root, a chord type and a string set and see the three inversions of the closed triad at once, each with an outline and a text tag; the shapes come from the same enumeration as the Práctica voicing (`triadShapes`) | 27 / 720 |
| 9 | `feat/aug-dim-ideas` | `6d5a965` | The 9 augmented and diminished chord ideas of the `more-ideas` spec (4 in major keys, 5 in natural minor keys; 23 and 17 ideas in all) | 27 / 746 |
| 10 | `feat/chord-builder` | `0dc4e54` | The "Constructor de acordes" tab: pick a root, a base type (the five Práctica types) and a 7th, 9th, 11th and 13th with their alterations; the chord name, its notes with degree and interval, a warning for the natural 11th over a major third, and every position on the fretboard | 29 / 823 |
| 11 | `feat/practice-clicks` | (this branch) | Práctica: a "Grupo de cuerdas" setting limits the prompts to the string sets 6-5-4, 5-4-3, 4-3-2 and 3-2-1 (several can be on); the owner answers by clicking the three notes of the triad on the fretboard and pressing "Comprobar" (the self-graded "Acerté / Fallé" buttons are gone); the first check of a prompt counts in "Aciertos" | 29 / 876 |

| 12 | `feat/interval-practice` | (this branch, on top of `feat/desktop-app`) | The "Intervalos" tab (random ascending interval, synthesized sound, Repetir / Siguiente) and the Práctica prompt change (no open-string note, highlighted note and chord quality) | 35 / 940 |
| 13 | `feat/voice-leading` (+ `feat/voice-leading-clarity`) | `063f9e5`, merged, released as `v0.3.0` | The "Conducción de voces" tab (mark a chord progression on a string set, check which changes were the closest, listen to yours and the recommended one) | 43 / 1086 |
| 14 | `feat/triad-recognition` | `cd085cd`, merged into `main` on 2026-11-13 (unreleased) | The "Reconocer tríadas" tab (name the quality and inversion of a triad that is shown, heard or both; score, mode and filters kept in `App`) | 45 / 1118 |

After the release: `feat/desktop-app` (based on `main`, 31 files / 894 tests) adds the Tauri desktop shell and the Windows installer; the built installer was checked by launching the program (window title, rendered page) and was then installed by the owner on 2026-10-20 (the rest of owner check A.11 is pending). The `0.2.0` installer (`Diappason_0.2.0_x64-setup.exe`, 1.89 MiB) was built on 2026-10-20 after the release but not launched by an agent; the owner still has to install it and run A.11 and A.12.

Integration: rows 1 to 12 are merged into `main`, so the stack is closed; new work branches from `main` (row 13, `feat/voice-leading`, was the first; it is merged and released as `v0.3.0`). `feat/more-ideas` holds only the spec; its ideas are implemented on `feat/aug-dim-ideas` (`src/core/harmony.ts` and the tests that list ideas).

## 4. What exists, by tab

- **Notas y escalas:** pick a root and a scale (or a single note); all positions drawn; labels as note names, degrees or intervals; 12 or 24 frets.
- **Detector de acordes:** click one fret per string (open/muted/unset via the column left of the nut); the app names the chord (inversions and slash chords such as `Am/C`, alternatives), lists its tones with degree and interval and the inversion. A complete inversion ranks above a chord missing its fifth.
- **Explorador de tonalidad:** clickable circle of fifths (outer major, inner relative minor), signature, relative/IV/V keys, the key's seven notes on the fretboard; degree table with function, triad and seventh; ideas per degree (23 major, 17 natural minor) with reasons and "tends to"; choose a chord to draw its notes; explanation of IV and V.
- **Práctica:** random prompt "Cuerda N (open note), nota X" (X is the chord root); chord types major, minor, diminished, augmented, major with flat 5th; root position, first and second inversion; "Mostrar respuesta" shows the chord, tones, bass note and draws every chord note, with a pink ring on the three notes of the closed triad (adjacent strings) that matches the prompt and a legend naming its strings. The owner answers by clicking the three notes on the fretboard (a click marks a plain dot without a label, a second click unmarks it, a fourth is ignored) and pressing "Comprobar": the notes and their order must equal one valid triad shape of the prompt's inversion with its root on the prompt's string, in any zone of the visible frets (on 24 frets the octave copy counts too). A status line says "Correcto." or "Incorrecto. ..."; the first check of a prompt counts in "Aciertos: X de Y" (a retry adds nothing; "Mostrar respuesta" before any check counts as a miss); after a correct check clicking and "Comprobar" stay disabled until "Siguiente". Settings are checkboxes (never empty, apply to the next prompt): chord types, inversions and "Grupo de cuerdas" (the four string sets). Práctica stays triads-only: sevenths and extensions will not be added there (owner decision, 2026-10-20).
- **Tríadas:** reference screen. Pick a root (12 notes, spelled like Práctica), a chord type (the five Práctica types) and a string set (6-5-4, 5-4-3, 4-3-2, 3-2-1); the three inversions of the closed triad are drawn together on the fretboard, each with a translucent outline band and a text tag (`Posición fundamental`, `Primera inversión`, `Segunda inversión`), and the `Posición fundamental` tag carries a gold star (`--gold`, owner request); only those notes are drawn, the chord root in orange. It follows the global label mode and the 12/24 fret selector (on 24 frets every shape repeats an octave higher). An inversion with no shape in the visible frets gets a line under the board. The three selectors reset when you leave the tab.
- **Constructor de acordes:** a free chord, no key needed. Pick a root (12 notes, spelled like Práctica for the chosen base type), a base type (the five Práctica types), a 7th (`Ninguna`, `Menor (b7)`, `Mayor (7)`, `Disminuida (bb7)`), a 9th (`b9`, `9`, `#9`), an 11th (`11`, `#11`) and a 13th (`b13`, `13`). It shows the chord name as a heading (`Cmaj7(9,#11)`, `C(add9)`; the 9th, 11th and 13th get `add` when there is no 7th), the tone list with note, degree and interval, a gold warning line for the natural 11th over a major third (`maj`, `aug`, `majb5`), and every position of the chord notes on the fretboard (the root in orange). It follows the global label mode and the 12/24 fret selector. Spelling is letter-faithful, so double accidentals appear (`Bbb`, `C##`). When two tones are the same key (for example `#9` over a minor third) the list shows both and the board draws one dot with the label of the earlier tone. The selectors reset when you leave the tab. The logic lives in `src/core/extensions.ts`.

- **Intervalos:** ear and name training, no fretboard. Shows `Nota de partida: E` and the interval name (`Segunda menor` ... `Octava justa`, the twelve ascending intervals); the start note is one of E3..D#4 (MIDI 52-63) so the arrival note is at most D#5. The two notes sound one after the other (triangle oscillators, 0.8 s each, 0.15 s gap, Web Audio, no audio files). "Repetir" plays the pair again, "Siguiente" shows a new prompt (never the same one twice in a row) and plays it. The pair also plays on entering the tab; if the browser blocks that, "Repetir" works. An optional timer (switch "Temporizador" and field "Segundos", 3 to 60, default 10, off by default; state kept in `App`, so it survives tab changes but not restarts) counts down from the moment a prompt appears and, at zero, shows and plays the next one; "Repetir", "Siguiente" and a settings change restart it (`clampTimerSeconds` in the core). The shared label and fret controls are hidden in this tab. The logic is in `src/core/intervalPractice.ts`, the sound in `src/ui/audioPlayer.ts`, the tab in `src/ui/IntervalPractice.tsx`. In jsdom there is no `AudioContext`, so tests use a fake player.
- **Reconocer tríadas:** recognition training, the opposite of Práctica (the ninth tab, right after "Práctica"; built on `feat/triad-recognition`, merged). A random closed triad on adjacent strings is presented in one of three modes ("Ver", "Escuchar", "Ver y escuchar"); you answer both its quality ("Tipo") and its inversion ("Inversión") and press "Comprobar", which says which parts were right, reveals the triad on the fretboard with its full name and offers "Escuchar de nuevo" and "Siguiente". The sound is a block chord and then an arpeggio, low to high, with the plucked-string sound; the score counts answers where both parts are right, kept while the app is open, together with the mode and the filters (state lives in `App`, like "Conducción de voces"). The label mode and fret count are the shared controls. Logic in `src/core/triadRecognition.ts`, the panel in `src/ui/TriadRecognition.tsx`. In jsdom there is no `AudioContext`, so the panel falls back to "Ver" with a note; tests inject a fake player.
- **Conducción de voces:** practice of smooth voice leading (the eighth tab, after "Intervalos"; `feat/voice-leading`). A random progression is shown (`C – F – G – C`, with its numerals, style and key; I–IV–V–I, ii–V–I, I–IV–I–V, the Andalusian cadence in A minor and others) with the string set and the first chord's inversion; the owner marks every chord as a closed triad on those three strings (the active chord is chosen with the step buttons or advances by itself). "Comprobar progresión" judges each change against the closest chain (fewest total frets moved, common tones staying put), marks the steps with ✓ / ✗, lists one entry per change (a summary plus one line per string, lowest first: "Cuerda 4: C# → A#, baja 3 trastes"; a hint above says to click an entry) (click it to see the owner's chord, the recommended one and the staying notes on the board) and plays the progression with a plucked-string sound; when something is wrong it adds a pause and the recommended progression. "Escuchar la mía" / "Escuchar la recomendada" replay either one, "Repetir progresión" clears the marks, "Siguiente" draws a new prompt; "Grupo de cuerdas" limits the string sets and "Aciertos: N de M" counts the first check of each prompt. Every fretboard now draws its fret markers as lightning bolts (`var(--muted)`). The label mode and fret count are the shared controls; settings and score live in `App` (kept across tab changes, not across restarts). Logic in `src/core/progressions.ts` and `src/core/voiceLeading.ts`, text in `src/ui/voiceLeadingText.ts`, the panel in `src/ui/VoiceLeadingPanel.tsx`, the sound in `src/ui/pluckPlayer.ts`. In jsdom there is no `AudioContext`, so tests inject a fake player (`src/test/voiceLeadingFixtures.ts`).
- **Afinador:** (the tenth tab, alone in the "Herramientas" group) a tuner for standard tuning at A = 440 Hz. Nothing is heard until "Activar micrófono". It names the open string nearest to the sound and shows the note, the frequency, a needle from -50 to +50 cents and "Aprieta la clavija", "Afloja la clavija" or "Afinada" (within 3 cents; it stays so up to 5). A string is marked after half a second in tune; the marks reset on leaving the tab. "Oír tono" plays a steady reference tone and pauses the reading. "Entrada" chooses the input (kept in `App` while it is open). Logic in `src/core/pitch.ts` and `src/core/tuner.ts`, wrappers in `src/ui/microphone.ts` and `src/ui/tonePlayer.ts`, the panel in `src/ui/Tuner.tsx`. Nothing is recorded, stored or sent.
- **Práctica prompt:** the title is `Cuerda 5, nota D` (no open-string note); the requested note is yellow (`--hl-note`) and the chord quality is in the accent color (`--hl-quality`).

- **Desktop app:** `npm run desktop:build` makes `src-tauri/target/release/bundle/nsis/Diappason_0.3.0_x64-setup.exe` (about 1.9 MiB, per-user, no administrator rights, Spanish installer, unsigned: SmartScreen asks for confirmation the first time). The program is a window titled `Diappason` (1280 x 800, minimum 900 x 600) that shows the production build; the app's behaviour is unchanged. The icon is `design/icon.svg` (a dark rounded square, a fretboard with a triad and a blue D); the generated sizes are in `src-tauri/icons/`. The identifier is `com.diappason.desktop` (publisher `Diappason`). `npm run desktop:dev` uses port 1420. `src-tauri/target/` is about 1.2 GB (3.3 GB with a dev build) and ignored by git.

Code layout: `src/core` (pure TypeScript, no React/DOM), `src/ui` (components and pure UI helpers), `src/app` (App, styles, tests that span tabs), `src-tauri` (the desktop shell), `design` (the icon source).

## 5. Decisions and conventions (owner)

- Note names are letters (cifrado): `C`, `Am/C`, `F#`. No solfège, no language switch.
- Interval notation: `J` (justa), `M`, `m`, prefix `aug`, prefix `dis`.
- Chord format is slash (`Am/C`); a complete inversion beats an extended chord missing its fifth.
- Horizontal fretboard (nut left), highest string drawn on top; 12 or 24 frets; "diapasón" is the owner's word for the fretboard.
- **String 1 is always the thinnest (high E), string 6 the thickest** in every label and prompt. Internally the code uses index 0 = lowest string (see `src/core/tuning.ts`); only the displayed number is flipped.
- Chord input: one fret per string, with open and muted.
- Minor keys are natural minor in the explorer.
- Practice: the answer is a closed triad on three adjacent strings (inversion named by the bottom note); only prompts that have such a triad are generated (root position with the root on strings 6-3, first inversion 4-1, second inversion 5-2, and a valid voicing within frets 0-12 spanning at most 5 frets counted inclusively, `MAX_TRIAD_SPAN = 4`), which supersedes the earlier "free voicing" rule; 623 of the 1080 candidate prompts are playable; frets 0-11; the root is spelled with the fewest accidentals (C#m, G#m, Gbaug); answered by clicking the fretboard and checked by the app (section 4).
- Triad explorer: every Práctica voicing is among the explorer's shapes (same rules, same code: `triadShapes` and `triadVoicing` share one enumeration), but Práctica answers are a subset: 41 of the 664 shapes on 12 frets are never a Práctica answer (for example, root at fret 12); 58 of the 720 (root, type, string set, inversion) combinations have no shape in the first 12 frets (all of them have one on 24 frets). Shapes are told apart by outline and text tag, not by colour; no new colour token.
- Theory text is generated by the assistant as rules of thumb; the owner wants any factual error reported even in approved text, and should check it against the course.

## 6. How we work (process)

- Superpowers flow: brainstorm (one question at a time) -> written spec in `docs/superpowers/specs/` -> owner approval -> plan in `docs/superpowers/plans/` (tasks with exact code and tests) -> owner approval -> subagent-driven execution: one fresh implementer per task (strict TDD, one conventional commit per task), a fresh task reviewer, fix rounds if needed, then a whole-branch review on the most capable model, one fix wave and a scoped re-review, then the finishing menu (merge / PR / keep).
- Models: Sonnet for implementers and reviewers; Opus for the final whole-branch review.
- The controller (main session) verifies claims itself (suite, `tsc`, commit contents, mechanical diffs of copy) and never fixes code itself.
- Commits: conventional, no AI attribution, no `Co-Authored-By`. Never push without the owner wanting it (branches are pushed after each stage).
- Persistence: Engram no longer exists. State lives in the repo (specs, plans with a Progress log, this file). Local, gitignored scratch ledgers live in `.superpowers/sdd/<plan>/` (ledger `progress.md`, briefs, task reports, review packages); they are NOT in git, so everything that matters is copied into the plans' Progress logs.
- Avoid bulk `sed` rewrites of test files (it broke files twice); the guard test `src/app/spanish.test.tsx` fails if English UI words reappear.

## 7. Document index

Specs (`docs/superpowers/specs/`): `2026-10-19-diapason-design.md` (original), `key-explorer-design`, `key-harmony-design`, `spanish-ui-design`, `more-ideas-design` (approved 2026-10-20, implemented on `feat/aug-dim-ideas`; section 8 holds the findings made while planning), `practice-design` (section 10 holds the final-review amendments), `practice-triad-marking-design`, `triad-explorer-design` (section 9 holds the amendments made while planning), `chord-builder-design` (approved 2026-10-20, implemented on `feat/chord-builder`; section 9 holds the findings made while planning), `practice-clicks-design` (approved 2026-10-20, implemented on `feat/practice-clicks`; section 9 holds the findings made while planning), `desktop-app-design` (approved 2026-10-20, implemented on `feat/desktop-app`; section 10 holds the findings made while planning), `voice-leading-design` (approved by the owner on 2026-11-10, implemented on `feat/voice-leading`), `triad-recognition-design` (approved by the owner on 2026-11-13, implemented on `feat/triad-recognition`, merged).
Plans (`docs/superpowers/plans/`): `diapason-ui-and-chord-tones`, `key-explorer`, `key-harmony`, `spanish-ui`, `practice`, `practice-triad-marking`, `triad-explorer`, `aug-dim-ideas`, `chord-builder`, `practice-clicks`, `desktop-app`, `voice-leading`, `triad-recognition`. Each ends with a Progress log: task commits, review findings, rulings, owner questions, deferred minors. Read the log of a plan to know what was decided and why.

## 8. Pending work

### A. Owner actions (nothing can proceed on these without the owner)

1. Run `npm run dev` and look at all ten tabs (including "Reconocer tríadas", "Tríadas", "Constructor de acordes" and "Conducción de voces"); report anything that looks wrong or reads badly. Checklists are in each plan's Task 5 (explorer, Spanish copy, practice).
2. Play the practice prompts on the real guitar and say whether they feel right.
3. Run `npm run dev`, open "Explorador de tonalidad" and check the 9 new augmented and diminished ideas against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-aug-dim-ideas.md`, then answer questions 26-27 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
4. Answer the open questions in section 9.
5. Done on 2026-10-20: the eleven stacked branches were fast-forward merged into `main` and tagged `v0.1.0`. Still to decide: merge `feat/desktop-app` into `main` (and tag the next version, see question 41).
6. Done: Rust and the Visual Studio Build Tools are installed (checked 2026-10-20) and the Tauri shell is built on `feat/desktop-app`; the installer check is item 11.
7. Run `npm run dev`, open "Práctica", press "Mostrar respuesta" and check the pink ring: is it readable on your screen, does it sit on the notes you would play, and do the voicings feel right on the guitar (every shape spans at most 5 frets)?
8. Run `npm run dev`, open "Tríadas" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-triad-explorer.md` (outline band, tags, root colour, empty-state line, 24 frets), then answer questions 20-25 in section 9.
9. Run `npm run dev`, open "Constructor de acordes" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-chord-builder.md` (names, spellings, warning, Spanish copy), then answer questions 28-33 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
10. Run `npm run dev`, open "Práctica" and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-practice-clicks.md` (string sets, clicking, "Comprobar", scoring, Spanish copy), then answer questions 34-37 in section 9 (you approved the spec on 2026-10-20; it is now implemented).
11. Installed by the owner on 2026-10-20 (the installer ran and the program was installed; the rest of the checklist below is still to be reported). Run `npm run desktop:build` (or take the installer from the branch's last build), run `src-tauri/target/release/bundle/nsis/Diappason_0.2.0_x64-setup.exe`, start Diappason from the Start menu and check it against the owner checklist at the end of `docs/superpowers/plans/2026-10-20-desktop-app.md` (SmartScreen, the six tabs, the icon, uninstall), closing Diappason before reinstalling or uninstalling (the Spanish installer text has an upstream bug that would show a literal `{{product_name}}` while the app runs) and ticking "delete app data" in the uninstall dialog to remove `%LOCALAPPDATA%\com.diappason.desktop`; then answer questions 39-41 in section 9 (38 is decided) in section 9.
12. Run `npm run dev` (and later `npm run desktop:dev`), open "Intervalos" and listen: both notes are audible, "Repetir" repeats the pair, "Siguiente" changes it, leaving the tab silences it; check the highlighted note and chord quality in "Práctica". Agents cannot hear audio, so this is the only real sound check; also confirm the sound plays inside the desktop window (the content security policy was not changed).

13. Run `npm run dev`, open "Conducción de voces": mark a progression, check it, listen (plucked sound, the pause, the recommended progression), try "Escuchar la mía" / "Escuchar la recomendada", "Repetir progresión", "Siguiente" and 24 frets. Agents cannot hear audio, so this is the only real sound check. Not done yet.
14. Run `npm run dev`, open "Afinador" and follow the owner checklist at the end of `docs/superpowers/plans/2026-12-30-tuner.md`: real guitar, real microphone or interface, comparison with a tuner you trust, and the permission prompt inside the installed app. Agents tested it only with generated sound.

### B. Implementation queue (after the owner's approvals)

1. Done: the augmented and diminished ideas are implemented on `feat/aug-dim-ideas`; only the owner's check is pending (A.3).
2. Done: the chord extension builder is implemented on `feat/chord-builder` (the "Constructor de acordes" tab); only the owner's check is pending (A.9).
3. Triad explorer: built on `feat/triad-explorer` (the "Tríadas" tab). Not built: showing one inversion only, the interval list under the board, exercises and saved progress. The videos are not in the repo (the folder `VIDEOS/` is gitignored and was moved); the owner described them.
4. Practice: saved progress. Done on `feat/practice-clicks`: limit the prompts to a string set, and answer by clicking the fretboard ("mark your fingering and the app verifies"); only the owner's check is pending (A.10). Dropped by the owner on 2026-10-20: sevenths and extensions in Práctica (the tab stays triads-only).
5. Done on `feat/desktop-app`: the Tauri desktop shell and the Windows installer, installed by the owner on 2026-10-20; the rest of the owner's acceptance is pending (A.11). Not built: auto-update, code signing, macOS and Linux, Microsoft Store.
6. Done: the tuner (the "Afinador" tab), merged into `main` with pull request 1 on 2026-12-30 (unreleased); spec `docs/superpowers/specs/2026-12-30-tuner-design.md`, plan `docs/superpowers/plans/2026-12-30-tuner.md`. Pending: the owner's check with a real guitar (A.14). Not built: alternate tunings, other reference pitches.

6. Open triads in "Tríadas" and "Marcar tríadas": done, merged into `main` on 2026-12-31 (pull request 2); only the owner's check is pending. Spec `2026-12-30-open-triads-design.md`, plan `2026-12-31-open-triads.md`; the owner checklist is at the end of the plan. Not built: open triads in "Reconocer tríadas" and "Conducción de voces".

### C. Deferred technical items (low priority; details in the plans' Progress logs)

- Accessibility: `role="tab"` without tabpanel or arrow keys; 24 tab stops on the circle and ~150 on the fretboard (roving tabindex); label-in-name for minor keys on the circle ("Em" visible vs "E menor, ..." name); focus lost after "Mostrar respuesta"/"Volver a la tonalidad"; no live region for new prompts; screen readers may read `F#`, `Bb`, `vii°`, `→` oddly; nested landmark labels; the degree table has no programmatic name and may overflow on narrow screens.
- Practice clicks (see the plan's Deferred minors): marked notes expose no pressed state (`aria-pressed` needs a `selected` prop on `Fretboard`), and after a correct check by keyboard focus drops to the body (move it to "Siguiente").
- Code nits: plain-object lookups accept inherited keys (`QUALITIES`, `DEGREE_INTERVALS`, `BASS_DESCRIPTIONS`); the `setPrompt` updater calls `random()`; very long test lines; the guard does not scan `title/alt/placeholder`; a lone English header "Note" would pass the guard (bare `note` is excluded on purpose); `getKey` called twice per circle node; test titles slightly stale ("spells roots with flats, except F#").
- Tests that only cover a sample (for example the exact-text check covers 16 of 40 idea reasons; the rest were verified once by script).

### D. Known gotchas

- Another process holds port 5173 on the owner's machine (probably their own dev server); agents used 5174 and stopped only their own process.
- Git prints "LF will be replaced by CRLF" warnings; harmless.
- Scratch scripts for checks go in the session scratchpad, never inside the project.
- `.superpowers/` is gitignored and local only.

## 9. Open questions for the owner

Content and wording (all are taste or teaching choices, not errors):

1. Roots that need a double sharp in "passing diminished" ideas (`#I°7` in F# major shows `Gdim7`; `#vii°7` in D# minor shows `Ddim7`): keep the plain names or show `F##dim7` / `C##dim7`? (See also question 27: the fallback makes sound-alike pairs look unrelated.) The 9 new ideas add 13 more such cases in 7 keys (for example `#II°7` in F# major shows `Adim7` instead of `G##dim7`, and `#iv°7` in C# minor shows `Gdim7` instead of `F##dim7`).
2. The IV/V explanation and its headings use major-key numerals ("Dominante (V)", "V → I") even in minor keys, where the numerals are i, iv, v. Adapt per mode?
3. `viim7b5` says it "tends to I, iii": is `iii` a destination you teach?
4. Check every idea reason and "tends to" against the course.
5. "Nota raíz" / "la raíz de V" vs "Posición fundamental" / "su fundamental": pick one term.
6. "El v de la menor natural" can read as "A minor"; suggested "El v de la escala menor natural".
7. "Tiende a: estable, no necesita resolver" is ungrammatical ("tender a" + adjective); suggested "Estable: no necesita resolver".
8. Mixed style "tercera mayor" and "3.ª" in the same reasons; suggested one style.
9. Phrases: "diatónica a la tonalidad" (suggested "propia de la tonalidad"), "actúa como una dominante" ("como un acorde de dominante"), "con la tonalidad" ("con la tonalidad actual"), "lo mismo vale para VII" ("lo mismo ocurre con VII"), "Borrar digitación" ("Borrar acorde" or "Borrar notas").
10. The tablist label "Modo" collides with the musical "modo"; suggested "Secciones" or "Vista".
11. Practice: do you like the root names (C#m, G#m, D#dim, Gbaug), or prefer flat names (Dbm, Abm)?
12. Practice bass hint: "la 5.ª bemol" or "la 5.ª disminuida"?
13. Practice answer: also show slash notation (`Daug/F#`) and mark the prompted root on the fretboard?
14. Do you use the keyboard? If yes, focus management after buttons disable themselves should be added.
15. Integration order and base branch for the stack (section 3).
16. Triad marking: is the pink ring readable on the real screen? If not, change `--mark` in `src/app/styles.css`.
17. Triad marking: should the legend also list the frets (for example "traste 6, 6 y 4")?
18. Follow-up, not adopted: voicings are capped at a span of 4 frets (5 counted inclusively), which removed 73 wide shapes such as E major root position from the open low E (`0 / 11 / 9`). Excluding open strings from the span (a real player uses them freely) would keep 26 more prompts (649 instead of 623). Adopt it?
19. Resolved: the pink ring on string 6 touching the fret numbers was fixed by moving the numbers down (`FRET_NUMBER_Y_OFFSET = 26`). No decision needed.
20. Triad explorer: root names follow the Práctica spelling (fewest accidentals, so the spelling depends on the chord type: the root of pitch class 1 is `Db` for major and augmented but `C#` for the other types; pitch class 3 is `Eb` except `D#` for diminished; pitch class 6 is `F#` except `Gb` for augmented). Do you prefer the other spelling for some roots?
21. Triad explorer: are the tags readable when two shapes sit close together? On 24 frets tags that would touch go on a second row (235 of the 240 chord and string-set combinations need it).
22. Triad explorer: the outline is a translucent band 30 units wide through the three notes, not a thin line. Readable, or prefer a thin line or another colour (`--accent` is used)?
23. Triad explorer: do you want the interval list of the triad (for example `R, 3, 5`) as text under the board?
24. Triad explorer: when no shape fits in the visible frets the line used to say "... en este grupo de cuerdas.", which was false for the 58 of 720 combinations whose shape exists just past fret 12. The wording was changed to "Sin forma de hasta 5 trastes para la <inversión> en los primeros 12 trastes. Prueba con 24 trastes." Does it read well?
25. Triad explorer: root, type and string set reset when you leave the tab (Práctica behaves the same; the key explorer keeps its selection). Keep them in the app state instead?
26. Augmented ideas: the `IIIaug` reason says "y todo el acorde conduce hacia i", but `Caug` and `Am` share two notes (C and E); only the G# moves (to A). Keep the wording, or drop "todo"?
27. Passing diminished chords that sound identical: a diminished seventh repeats every 3 semitones, so in one key several ideas share exactly the same four pitches. The final review showed this happens in ALL 24 keys, two pairs per key (48 in all); the examples below are only C major and A minor (C major: `#II°7` `D#dim7` = `#IV°7` `F#dim7`, and `#V°7` `G#dim7` = `vii°7` `Bdim7`; A minor: `#i°7` = `#III°7` and `#iv°7` = `#VI°7`). Only the spelling and the chord they lead to differ. The double-sharp fallback of question 1 makes some pairs look unrelated: in E major `#II°7` shows `Gdim7` and `#IV°7` shows `A#dim7` (same pitches), and in F# major `#II°7` shows `Adim7` and `#IV°7` shows `B#dim7`, so the fretboard shows flat-spelled dots in a sharp key. Keep them as separate ideas, or add a note such as "suena igual que ..." to each reason?
28. Chord builder, names: the name rule is deterministic but wordy (`Cmaj7(9)` instead of `Cmaj9`, `C7(9)` instead of `C9`, `C(add9)`, `Db(addb9)`, `C7(bb7)(13)`). Do you want the usual shortcuts for the common cases?
29. Chord builder, diminished 7th on any base: it is allowed everywhere (`C7(bb7)`, `Cm(bb7)`, `Caug(bb7)`). Keep it, or restrict it to the diminished base type? Note that `bb7` and `13` are the same note, so any chord with both repeats a pitch class (720 of the 8640 chords).
30. Chord builder, warnings: only the natural 11th over a major third is flagged. Which others do you want? The sweep found these repeated notes, none flagged: `#9` over a minor or diminished third (the same key as the third), `#11` over a flat fifth, `b13` over a sharp fifth, `bb7` with `13`.
31. Chord builder, root spelling: the root uses the Práctica spelling, chosen from the triad only (`Db` rather than `C#` for major). For 506 of the 8640 chords the other spelling would need fewer accidentals in total (for example `Dbaug(addb9)` shows `Ebb`, while `C#aug(addb9)` would show a plain `D`), and 2448 chords contain a double accidental. Prefer another spelling for some roots?
32. Chord builder, shared keys: when two tones are the same pitch class (for example `Cm(add#9)`: `Eb` and `D#`) the list shows both but the board draws one dot with the label of the earlier tone (`Eb` or `b3`). The worst case is `bb7` with `13` both chosen (720 chords): the 13th never shows on the board, because the earlier tone wins. For example on `Cdim7(#9,#11,13)` none of the three chosen extensions changes the board at all; only the tone list shows them. Keep, or show both labels on that dot?
33. Chord builder, tab memory: the chord builder selections (root, base type and extensions) reset when you leave the tab. Keep them in the app state instead, as asked for the triad explorer in question 25?
34. Practice clicks, hint: the status line does not say which note was wrong. Would you like a hint after a miss (for example "la nota del bajo no es la correcta")?
35. Practice clicks, scoring: "Mostrar respuesta" before any check counts as a miss. Do you prefer that it does not count?
36. Practice clicks, marked notes: they never show a name. Should they show their names after a correct check?
37. Practice clicks, layout: the fretboard now sits right under the buttons and the status line, and the answer details and the three settings groups moved below it, so clicking needs no scrolling. Keep it, or put the settings back above the board?
38. Desktop app, identifier: DECIDED on 2026-10-20. The owner chose `com.diappason.desktop` before the first install; it also removed Tauri's `.app` warning. The install folder (`%LOCALAPPDATA%\Diappason`) and the uninstall registry key are keyed by `productName`, not by the identifier, so even a later change would upgrade in place and only leave old WebView data behind (the app stores nothing today).
39. Desktop app, icon: do you like it (a dark rounded square, a fretboard with two green notes and an orange root, a big blue D)? It can be replaced at any time with one command and a commit (`docs/MAINTENANCE.md` section 10).
40. Desktop app, signing: the installer is unsigned and SmartScreen warns the first time. If you ever share it with others, consider a code-signing certificate.
41. Desktop app, version: should the desktop version follow the app version (0.1.0 now, 0.2.0 with the next release) or stay separate? The plan keeps them identical (one place, `package.json`, plus the Rust package version).

## 10. How to resume in a new session

1. Start from an up-to-date `main`; run `npm test` to confirm the baseline (60 files / 1375 tests).
2. Read this file, then the Progress log at the end of the relevant plan.
3. Tell the assistant what to do next, for example: "Lee docs/superpowers/STATUS.md y sigamos con la pendiente B.4 (progreso guardado de la práctica)", or give the owner's answers to section 9.
4. Follow the process in section 6. New work starts with a spec, not with code.
