# Tuner tab ("Afinador"): design

Date: 2026-12-30. Status: approved by the owner on 2026-12-30 (mockup and spec).

## Intent and why

The owner practises with a real guitar next to the app, and every exercise assumes it is in tune. This tab tunes it without leaving Diappason: play an open string, see which string it is and whether to tighten or loosen the peg.

## Goals

- A tenth tab, "Afinador", in a new sidebar group, "Herramientas".
- Standard tuning (E A D G B E, A = 440 Hz), with the string detected automatically.
- A reading with the note, the string number, the measured and target frequency, a needle from -50 to +50 cents, and an instruction in words.
- Six string cards, from string 6 (left) to string 1 (right), that show which strings are already in tune.
- A reference tone for each string ("Oír tono"), usable without a microphone.
- An input selector, so either a microphone or an audio interface works.

## Non-goals

- Alternate tunings, a capo, or another reference than A = 440 Hz.
- A chromatic tuner, other instruments, or tuning several strings at once.
- Checking exercises by listening to the guitar.
- Recording, saving or sending audio, and saved tuning history.

## Behaviour

**Entering.** The microphone is never opened by itself. The panel says "Toca una cuerda al aire" and offers "Activar micrófono", with the line "El audio se analiza en tu computadora. No se graba ni se envía."

**Listening.** Before the first note the panel keeps "Toca una cuerda al aire". With a note:

- The string is the open string nearest in cents.
- Within 3 cents: "Afinada" in green. Below: "Aprieta la clavija" and "Está grave: -18 cents". Above: "Afloja la clavija" and "Está aguda: +12 cents".
- Beyond 50 cents the needle rests at the end of the scale and the text gives the real difference. A string that is very far off can be nearer to a neighbouring string; the reading then names that neighbour. The reference tones cover that case.
- When the sound fades, the last reading stays, dimmed, until the next note.

**Cards.** A string becomes "Afinada" after its reading stays within 3 cents for half a second. Playing it again out of tune returns it to "Pendiente". A line counts "N de 6 cuerdas afinadas". The marks reset on leaving the tab.

**Reference tone.** "Oír tono" plays a steady tone until "Detener", or until another string's tone starts. The reading pauses while a tone sounds, because the microphone would hear the app itself.

**Input.** "Entrada" lists the available inputs once access is granted (their names are hidden before that). Changing it restarts listening. The choice is kept while the app is open.

**Stopping.** "Detener", leaving the tab, or closing the app releases the microphone.

**Errors.** Each one offers "Intentar de nuevo" and leaves the reference tones working:

| Cause | Message says |
|---|---|
| Permission denied | the microphone is blocked, and where to allow it |
| No input found | connect a microphone or an audio interface |
| Input busy or unreadable | another program may be using it |
| Input unplugged while listening | the input was disconnected |

**Shared controls.** "Etiquetas" and "Trastes" are hidden, as in "Intervalos".

## Approaches to pitch detection

1. **Normalised autocorrelation (McLeod pitch method), written in `src/core`** (chosen): about 60 lines, no dependency, testable with generated sound, and it does not need a strong fundamental.
2. The peak of an FFT: simple, but at 48 kHz a 4096-sample window has bins 11.7 Hz apart, while one semitone at low E is about 5 Hz. It also picks a harmonic when the fundamental is weak.
3. A pitch library: less code to own, but one more dependency for a small algorithm.

### Feasibility check (2026-12-30, throwaway script, generated sound only)

4096 samples at 48 kHz, 40 random detunings per string, 12 slightly inharmonic partials:

| Signal | Median error, worst string | Largest error |
|---|---|---|
| Clean | 0.01 cents | 0.08 cents |
| Noise at 20 dB | 1.7 cents | 5.4 cents |
| Noise at 20 dB, weak fundamental | 0.6 cents | 2.2 cents |
| Noise at 10 dB | 5.8 cents | 19.9 cents |

No reading landed on the wrong octave. One reading took about 6 ms. So a single reading is not steady enough in a noisy room for a 3-cent margin: readings must be smoothed and unclear ones rejected. None of this used a real guitar or microphone.

## Design

- `src/core/pitch.ts`: samples and sample rate in; frequency and clarity out, or `null` for silence or an unclear sound.
- `src/core/tuner.ts`: nearest string, cents, the 3-cent rule, smoothing (a median of recent readings, cleared when the string changes) and the half-second rule. Time is an argument, so there is no module state. It uses `STANDARD_GUITAR` and the existing `midiToFrequency`.
- `src/ui/microphone.ts`: an interface over `getUserMedia` and an `AnalyserNode`, with a fake for tests, like `NotePlayer`. It requests echo cancellation, noise suppression and automatic gain **off**, because they distort a sustained note.
- `src/ui/tonePlayer.ts`: a steady oscillator. The plucked sound is not reused: `pluckSamples` rounds its period to whole samples, which by calculation puts string 1 about 10 cents flat at 48 kHz. That is fine for the exercises, not for a tuning reference.
- `src/ui/Tuner.tsx` for the tab, `src/ui/tunerText.ts` for its text, then the wiring in `App.tsx`, `Sidebar.tsx` and `navIcons.tsx`.

**Desktop.** No Tauri permission or CSP change is expected. In wry 0.57.0 (the locked version) a microphone request without a handler falls through to WebView2's own prompt. This was read in the source, not run. If the prompt fails on the owner's PC, the fallback is an explicit handler in the Rust shell.

**Accessibility.** The state is always in words, never colour alone. Screen readers hear changes of string or state, not every cents value. The needle does not animate under reduced motion.

## Verification

- Core: generated tones for the six strings, flat and sharp, with noise, a weak fundamental and silence.
- UI: a fake microphone and a fake player for each state, each error, and release of the microphone on leaving.
- A real browser at 1280x800 and 900x600, with a generated file as the microphone. The sidebar must still fit at 600 px high with its tenth item.
- Owner only: the real guitar, the real input, the comparison with a tuner they trust, and the Windows prompt in the installed app.

## Builder's calls (owner may correct)

- The 3-cent margin and the half second.
- Marks reset on leaving the tab.
- The microphone always waits for "Activar micrófono", even after permission was granted.
- No keyboard shortcuts in this tab.

## Coordination

Saved progress (B.4) is in progress separately and may also touch `App.tsx`. The tuner stores nothing, so any conflict should be limited to the wiring.

## Amendments made while implementing (2026-12-30)

An independent review of the code led to these changes:

- A string in tune stays "Afinada" until it is more than 5 cents off. With a single 3-cent limit the text flickered at the margin. Entering still needs 3 cents.
- The smoothing uses 7 readings, not 5.
- Sounds under 65 Hz are ignored, so 50 and 60 Hz mains hum is not taken for string 6. A reading more than a semitone away never unmarks a string.
- The green zone of the scale covers the 3-cent margin; the mockup drew 5.
- When only the chosen input is gone, the message says so and the next attempt uses the default input.

Known limit: a loud electrical buzz at 100 or 120 Hz with no string sounding can still show a reading for string 5, although it no longer changes the marks.
