# Voice-leading practice: design

Date: 2026-11-10. Status: draft, waiting for the owner's approval.

## 1. Intent

The owner studies triads on adjacent strings and their inversions (video course, theory only, no songs). Today Diappason teaches each inversion on its own (Práctica, Tríadas), so inversions feel like three shapes to memorize. This feature turns them into a tool: given a chord progression, move from chord to chord with the least hand movement. Each string carries one voice; each voice goes to the nearest note of the next chord, and a note common to both chords stays put. Choosing the right inversion is how you get there.

Success: the owner can take any common progression on any string set and find, without thinking of shapes, the inversion that keeps the hand in place; and hears why it matters (the short path sounds connected, the long one jumps).

## 2. Goals, non-goals, anti-goals

Goals
- A new tab, "Conducción de voces", with random progressions from a fixed repertoire of common progressions in major and minor keys, each labelled with the style it comes from.
- The owner marks the whole progression on one fretboard, then checks once.
- The check says, per chord change, whether it was the closest choice, how many frets each voice moved, and which notes stayed; a non-closest change gets the recommended voicing drawn next to the owner's.
- Sound: after checking, the app plays the owner's progression and then the recommended one.
- "Repetir progresión" and "Siguiente" after checking.

Non-goals
- Seventh chords, extensions, sus chords: triads only (major, minor, diminished, and the augmented/majb5 types never appear because they are not diatonic in this repertoire).
- Songs, rhythm, tempo, user-written progressions, saved progress (B.4 is separate work).
- Microphone input.

Anti-goals (it would fail even if it technically works)
- Judging a change as wrong when it is tied for the shortest movement.
- One mistake cascading: a wrong F must not make G and the last C wrong too.
- A cluttered board where the owner cannot tell which dots belong to which chord.

## 3. Decided by the owner

- The app chooses the progression; the owner does not pick songs or progressions.
- The app forces the inversion of the first chord (to practice every starting point).
- The whole progression is marked first and checked once at the end (not chord by chord).
- Layout A from the brainstorm mockups: one fretboard, a row of steps on top (`C ✓ · F · G · C`) that says which chord is being marked, the previous chord shown as ghost dots (dashed outline) so the movement is visible.
- Progressions are labelled by style ("I–V–vi–IV, típica del pop"), and all styles are mixed.
- On a non-closest change the app shows the closer recommendation.
- After checking, both "Repetir progresión" (same progression, marks cleared) and "Siguiente" (new progression) are available.
- The practice has sound.

## 4. Behaviour

### 4.1 The prompt

A prompt is: a key (one of 12 major or 12 minor, random), a progression from the repertoire (section 4.6) in that key, a string set (one of 6-5-4, 5-4-3, 4-3-2, 3-2-1, among those enabled in the settings) and the inversion of the first chord (root position, first or second inversion, random).

Shown text, for example:
- Title: `C – F – G – C` (chord names), and under it `I–IV–V–I · típica de la música clásica · C mayor` (the roman numerals, the style label, the key name as the app already writes it).
- `Cuerdas 3-2-1 · empieza en C en primera inversión` (the inversion words as Práctica writes them).
- A one-line reminder of the idea: `Lleva cada voz a la nota más cercana del acorde siguiente; las notas comunes se quedan quietas.`

A prompt is only generated if every chord has at least one closed triad on that string set within the visible frets, and the forced first inversion exists there (redraw otherwise, like Práctica does).

### 4.2 Marking

- The step row shows one button per chord. The active step is outlined; a step with three notes marked gets a check sign. Clicking a step makes it active (to fix it).
- Only the three strings of the string set accept clicks. Each string holds exactly one note per chord: clicking a fret on a string that already has a note for this chord moves it there; clicking the marked fret again removes it.
- When the active chord has its three notes, the next empty step becomes active automatically (builder's call on the exact rule; the owner can always click a step).
- The board shows the active chord's marks as solid dots and the previous chord's marks (the step before the active one) as ghost dots. Other chords are not drawn. Step 1 has no ghost; after an incomplete step the ghost shows whatever marks that step has.
- Marked dots carry no labels before the check (as in Práctica), so the board does not give away the notes.
- "Comprobar progresión" is enabled when every chord has three notes.

### 4.3 Judging

Distance: on a fixed string set each string is one voice, so a voice's movement is the absolute fret difference on its string, and a change's movement is the sum over the three strings.

For each chord the app first checks that the three marks form a closed triad of that chord on the string set (same validity rule as the Práctica answer, any inversion and position allowed). For the first chord it also checks the forced inversion.

For each change from chord N to chord N+1:
- The reference is the owner's chord N if it was valid; otherwise the recommended voicing of chord N (so one error does not cascade).
- The candidates are every closed triad shape of chord N+1 on the string set within the visible frets, any inversion. The minimum movement among them defines "closest"; every candidate with that movement counts as correct (ties accepted).
- The change is correct when the owner's chord N+1 is valid and its movement equals the minimum.

The progression is correct when the first chord is valid with the forced inversion and every change is correct.

Precise rules (assistant's calls after the builder check):
- "Valid" means exactly the Práctica answer rule: a closed triad (pitch rising string to string, span at most `MAX_TRIAD_SPAN`). A wide or open voicing of the right notes is invalid and gets "Tu N.º acorde no es X".
- "Closest" compares across the whole visible board (with 24 frets, octave copies are candidates too), not within a hand position.
- The recommended voicing of chord N+1 is the closest shape to the reference of that change, ties going to the lower shape (`triadShapes` order). When chord 1 is invalid or not in the forced inversion, its recommended voicing is the lowest shape of the forced inversion.
- The recommended progression that plays (4.5) is one chain: the owner's chord 1 if valid with the forced inversion (otherwise its recommended voicing), then at each change the closest shape to the previous chain element.

### 4.4 Feedback after "Comprobar progresión"

- Each step in the row turns correct or incorrect.
- A result list, one line per change, for example:
  - `C → F: correcto. E sube 1 traste, G sube 2, C se queda. Total: 3 trastes.`
  - `F → G: tu G movía 7 trastes en total; la más cercana mueve 3 (G en segunda inversión).`
  - For an invalid chord: `Tu tercer acorde no es G.` / for the first chord: `El primer acorde debía ser C en primera inversión.`
- Selecting a change (clicking its line or its step) draws the owner's two chords and, if wrong, the recommended voicing of chord N+1 in a third color, with a short legend. Common notes are highlighted.
- After the check the dots show their labels (following the global label mode).
- "Aciertos: X de Y" counts progressions; only the first check of a prompt counts, as in Práctica.
- Buttons: "Repetir progresión" (clears the marks, same prompt, the check does not count again) and "Siguiente".

### 4.5 Sound

- Each chord sounds as a block (three notes together, from the marked frets in standard tuning), about 1 s each with a short gap.
- The sound is a plucked guitar string synthesized with the Karplus-Strong algorithm in Web Audio (no audio files). Owner decision: only this tab gets the guitar sound; Intervalos keeps its triangle tone unchanged.
- Right after the check: the owner's progression plays; if any change was wrong, the recommended progression plays after a short pause. The recommended progression starts from the owner's first chord if valid (otherwise from a valid shape of the forced inversion) and takes the closest shape at each change (ties: the lower shape, like `triadShapes` orders them).
- Buttons "Escuchar la mía" and "Escuchar la recomendada" replay them; a new play stops the one in progress.
- If Web Audio is missing, the buttons are hidden or disabled and the rest works (as in Intervalos).

### 4.6 Repertoire (builder may adjust labels, not the idea)

Major keys:
- I–IV–V–I, típica de la música clásica
- I–V–vi–IV, típica del pop
- I–vi–IV–V, típica de los años 50
- vi–IV–I–V, típica del pop
- ii–V–I, típica del jazz (aquí en tríadas)
- I–IV–I–V, típica del rock y el folk

Minor keys (chords from the key; the V is major, from the harmonic minor, where marked):
- i–iv–V–i, típica de la música clásica (V mayor)
- i–VI–III–VII, típica del pop y el rock
- i–VII–VI–V, la cadencia andaluza (V mayor)
- ii°–V–i, típica del jazz en menor (V mayor)

Chord names are spelled from the key (letter-faithful, as the key explorer does), not with Práctica's root spelling.

### 4.7 Settings

- "Grupo de cuerdas": the four string sets as checkboxes, never empty, applied to the next prompt (as in Práctica).
- The global 12/24 fret selector and the label mode apply. Shapes count within frets 0..fret count.
- Settings and the score live in `App` state like Práctica (reset on restart).

## 5. Constraints

- Follow the project conventions (README, STATUS): pure logic in `src/core` (no React/DOM), UI in `src/ui`, interface in neutral Spanish with tú, code/comments/tests in English, strict TDD with Vitest, the no-English guard test must keep passing.
- Reuse what exists: chord construction and key spelling from `harmony.ts`/`keys.ts`, shape enumeration and validity from `practice.ts` (`triadShapes`, the Práctica answer check), the fretboard component, the Web Audio approach of `audioPlayer.ts` (it needs a way to play chords, not only pairs; tests use a fake player because jsdom has no AudioContext).

## 6. Left to the builder

- Module and component names, how `NotePlayer` grows to play chords, exact colors (use existing CSS tokens), exact timing values, the auto-advance rule between steps, where the result list sits, and whether triad shape enumeration must be generalized to accept a spelled chord from a key.

## 7. Calls made by the assistant (owner may override)

- Distance is the sum of fret movement over the three strings; ties all count as correct.
- Each change is judged from the owner's own previous chord (or the recommended one if the previous chord was invalid).
- The ghost shows only the previous chord.
- One note per string per chord; clicks only on the three strings of the set.
- The repertoire in 4.6, harmonic-minor V where marked, and keys spelled from the key.
- The reminder line under the prompt.
- Sound plays automatically after the check; replay buttons as described.
- Validity follows the Práctica closed-triad rule; "closest" spans the whole visible board; the recommended voicing and the recommended chain follow the precise rules in 4.3.
- Ghost on step 1 and after an incomplete step as in 4.2.
