# Changelog

All notable changes to Diappason are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The app is a personal study tool, so versions are tagged by hand (see `docs/MAINTENANCE.md`, section 8).

## [Unreleased]

### Open triads

- "Tríadas": a "Disposición" selector switches between closed and open triads. Open ones are drawn on the eight string sets that skip one string (6-5-3, 6-4-3, 6-4-2, 5-4-2, 5-3-2, 5-3-1, 4-3-1, 4-2-1) and may reach 6 frets.
- "Marcar tríadas": a "Disposición" group turns closed and open triads on or off (closed only at first), with its own string sets for the open ones. An open prompt names its strings.

### Tuner

- New "Afinador" tab (the tenth), in a new sidebar group, "Herramientas". It listens to an open string, detects which one it is and says whether to tighten or loosen the peg, with a needle from -50 to +50 cents. A string counts as in tune within 3 cents, held for half a second.
- "Oír tono" plays a steady reference tone for each string, and works without a microphone. "Entrada" chooses the audio input. The microphone opens only after "Activar micrófono" and is released on "Detener" or on leaving the tab.
- The sidebar is more compact below 640 px of height, so ten tabs and both shared settings fit in the minimum window.

### Visual redesign, stage 3 (`feat/redesign-fretboard`)

- Fretboard: graded and wound strings, ivory nut, octave frets emphasized, larger dots with a pop-in.

### Visual redesign, stage 2 (`feat/redesign-practice`)

- Shared practice layout: the four practice tabs share a header, a prompt card and an action row; "Marcar tríadas", "Reconocer tríadas" and "Conducción de voces" add a score ring, a streak chip and a feedback banner ("Intervalos" has a title-only header).
- Clicking a button, pill, fretboard position or sidebar tab no longer keeps focus on it, so `Enter` and `Space` shortcuts keep working after a mouse click (Tab focus is unchanged).
- Keyboard shortcuts on the practice tabs (see the README): `Enter` to check, `→` for next, `Space` to replay or repeat, and `1`–`5` and `Q` `W` `E` in "Reconocer tríadas". They are ignored while typing in a field.

### Visual redesign, stage 1 (`feat/visual-redesign`)

- Sidebar navigation, button hierarchy, Inter font. A left sidebar replaces the tab row: the brand on top, the tabs grouped under "Explorar" and "Practicar" with small icons, and the "Etiquetas" and "Trastes" settings at the foot (segmented controls, shown only on the tabs that use them). Below 1000 px it narrows to about 180 px; names and options stay readable and it fits a 600 px tall window.
- "Explorador de tonalidad" is now "Tonalidad" and "Práctica" is now "Marcar tríadas".
- The "Trastes" options now read 12 then 24.
- Design tokens, the bundled Inter font (latin subset, no network), visible focus rings, reduced-motion support, and a primary / secondary / ghost button hierarchy with answer pills.

### Triad recognition (`feat/triad-recognition`)

- New "Reconocer tríadas" tab (the ninth, right after "Práctica"): the opposite of Práctica. The app presents a closed triad on adjacent strings and you name its quality and inversion, by sight ("Ver"), by ear ("Escuchar") or both ("Ver y escuchar"). "Comprobar" says which part was right, reveals the triad on the fretboard with its full name, and "Escuchar de nuevo" and "Siguiente" follow.
- The triad sounds as a block chord and then arpeggiated low to high with the plucked-string sound (Web Audio). A session score counts the answers where both parts were right; it, the mode and the filters are kept across tab changes (they live in `App`), not between sessions. Where there is no audio (for example jsdom), the panel falls back to "Ver" with a note.
- The shared label and fret controls apply. The Spanish guard test covers the new tab; 45 test files, 1118 tests.

### Pending work

As listed in `docs/superpowers/STATUS.md`:

- Saved progress in Práctica (score and history kept between sessions).
- Desktop app: the owner installed it on 2026-10-20; still to report: starting it from the Start menu, the six tabs, the icon and uninstalling (acceptance). Code signing and auto-update are not planned.
- Owner acceptance: the owner has tried the app in a browser, but the open questions (numbered 1-41 in `docs/superpowers/STATUS.md`, section 9) still wait for answers.

## [0.3.0] - 2026-11-10

### Voice leading (`feat/voice-leading`)

- New "Conducción de voces" tab (the eighth): a random chord progression is shown with a string set and the first chord's inversion; you mark each chord as a closed triad on three adjacent strings. "Comprobar progresión" compares every change with the closest chain (fewest frets moved, common notes staying put), marks each step and lists one line per change; clicking a line shows your chord, the recommended one and the notes that stay on the fretboard.
- The progression is played with a synthesized plucked-string sound (Web Audio); when a change is not the closest, a pause and the recommended progression follow. "Escuchar la mía", "Escuchar la recomendada", "Repetir progresión" and "Siguiente" are available, "Grupo de cuerdas" limits the string sets and "Aciertos" counts the first check of each prompt. Settings and score are kept while the app is open, not between sessions.
- Each result lists the string, the note it leaves and the note it reaches ("Cuerda 4: C# → A#, baja 3 trastes"), and a hint above the results says they can be clicked. The fret markers of every fretboard are now lightning bolts in a brighter colour.
- The Spanish guard test covers the new tab; 43 test files, 1086 tests.

## [0.2.0] - 2026-10-20

### Interval practice (`feat/interval-practice`)

- New "Intervalos" tab (the seventh): a random start note and one of the twelve ascending intervals, from a minor second to the octave. The two notes are played one after the other with synthesized sound (Web Audio, no audio files); "Repetir" plays the pair again and "Siguiente" shows a new prompt. There is no fretboard, and the same prompt never appears twice in a row.
- Optional timer in "Intervalos": a switch and a field for the seconds (3 to 60, default 10, off by default). The countdown starts when the interval appears; at zero the next interval is shown and played. "Repetir", "Siguiente" and a change of the settings restart it. The settings are kept while the app is open, but not between sessions.
- Práctica: the prompt title no longer shows the open-string note ("Cuerda 5, nota D"); the requested note is highlighted in yellow and the chord quality in the accent color.
- 4 new test files; 35 test files, 940 tests.

### Desktop app (`feat/desktop-app`)

- Windows desktop shell with Tauri 2 in `src-tauri/`: a window titled `Diappason` (1280 x 800, minimum 900 x 600) that shows the production build; `src/core`, `src/ui` and `src/app` are unchanged.
- `npm run desktop:build` produces a per-user, unsigned NSIS installer (`Diappason_0.1.0_x64-setup.exe`, about 1.9 MiB, Spanish installer language, identifier `com.diappason.desktop`, publisher `Diappason`); `npm run desktop:dev` opens the window on the dev server (fixed port 1420).
- New icon, designed as `design/icon.svg` (a fretboard with a triad and a D) and generated with `tauri icon`.
- A test keeps the version, product name, window title, bundle target, port, content security policy and icon files consistent (13 new tests; 31 test files, 894 tests).

## [0.1.0] - 2026-10-20

First complete version. Built over 2026-10-19 and 2026-10-20 as a stack of branches, each on top of the previous one. Features are listed in the order they were built.

### UI and chord tones (`feat/ui-and-chord-tones`)

- Vite + React + TypeScript scaffold with Vitest.
- Music-theory core: notes, standard tuning, fretboard positions, intervals, scales and chord detection.
- Horizontal SVG fretboard (nut on the left, highest string on top), 12 or 24 frets.
- Notes and scales tab, with labels as note names, degrees or intervals.
- Chord detector tab: one fret per string with open and muted strings; names inversions and slash chords (`Am/C`), lists tones with degree and interval; a complete inversion ranks above a chord missing its fifth.
- Interval notation `J`, `M`, `m`, `aug`, `dis`.

### Key explorer (`feat/key-explorer`)

- Clickable circle of fifths with 24 keys (outer ring major, inner ring relative minor).
- Key panel: signature, relative key, IV and V keys, the key's seven notes on the fretboard. Minor keys are natural minor.

### Key harmony (`feat/key-harmony`)

- Degree table with function, diatonic triad and seventh for each degree.
- 31 chord ideas (across major and natural minor keys) with a reason and a "tends to" note; choosing a chord draws its notes on the fretboard.
- Explanation of the dominant (V) and subdominant (IV).
- Letter-faithful spelling with double accidentals.

### Spanish UI (`feat/spanish-ui`)

- The whole interface in neutral Spanish (tú form), plural-aware wording, `lang="es"` on the page.
- A guard test (`src/app/spanish.test.tsx`) fails if English UI words reappear.

### Práctica (`feat/practice`)

- Fourth tab with random prompts such as "Cuerda 5 (A), nota D: acorde mayor" and a revealed answer.
- Guitarist string numbering: string 1 is the thinnest, string 6 the thickest.
- New chord quality `majb5` (major with a flat 5th).
- Settings for chord types and inversions; score counter.

### Triad marking on the practice answer (`feat/practice-triad-marking`)

- The answer marks, with a pink ring and a legend, the one closed triad on three adjacent strings that matches the prompt.
- Prompts with no such triad are no longer generated (623 of 1080 candidate prompts are playable).
- Default fret count became 12.

### Triad explorer tab (`feat/triad-explorer`)

- "Tríadas" tab: pick a root, a chord type and a string set and see the three inversions at once, each with an outline band and a text tag.
- The root position tag carries a gold star.
- Shapes come from the same enumeration as the Práctica voicing (`triadShapes`).

### Augmented and diminished ideas (`feat/aug-dim-ideas`)

- 9 new ideas in the key explorer (4 in major keys, 5 in natural minor keys), 40 in total (23 major, 17 minor). The design spec was written on `feat/more-ideas`, which holds only that spec.

### Chord builder tab (`feat/chord-builder`)

- "Constructor de acordes" tab: root, base type, 7th, 9th, 11th and 13th with alterations.
- Shows the chord name, the notes with degree and interval, a warning for the natural 11th over a major third, and every position on the fretboard.
- Logic in `src/core/extensions.ts`; 8640 chord combinations are swept by a test.

### Práctica string sets and click answers (`feat/practice-clicks`)

- "Grupo de cuerdas" setting limits prompts to the string sets 6-5-4, 5-4-3, 4-3-2 and 3-2-1.
- You answer by clicking the three notes of the triad on the fretboard and pressing "Comprobar"; the self-graded "Acerté / Fallé" buttons are gone.
- The first check of each prompt counts in "Aciertos". Práctica stays triads-only.

### Default 12 frets

- The fretboard starts with 12 frets (24 is still selectable). The original design had 24 as the default; the change was made on `feat/practice-triad-marking` (commit `1aeb2f1`).

### Rename to Diappason (`feat/rename-diappason`)

- The app is now called Diappason (page title, heading, package name). The folder and the GitHub repository keep the name Diapason.

### Tests at release

- 29 test files, 881 tests passing; `tsc --noEmit` clean; `npm run build` succeeds.

### Notable decisions

- Note names are letters, with no solfège and no language switch.
- Core string index 0 is the lowest string; only the displayed string number is flipped (string 1 is the thinnest).
- The chord detector's templates stay separate from the ideas table, so adding ideas cannot change detection.
- `maj7#11` and `majb5` live only in `src/core/harmony.ts`.
- A practice triad spans at most 5 frets counted inclusively (`MAX_TRIAD_SPAN = 4`).
- Práctica fret 12 is never used for the root, because it repeats fret 0 on the same string.
- Práctica answers are checked by shape, and any zone of the visible neck counts.
- Práctica stays triads-only; sevenths and extensions are in the chord builder instead.
- Selections in Práctica, Tríadas and Constructor de acordes reset when you leave the tab.
- Theory text is generated by the assistant as rules of thumb and should be checked against the owner's course.
