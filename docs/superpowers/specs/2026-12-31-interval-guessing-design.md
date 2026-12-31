# Interval guessing ("Adivinar"): design

Date: 2026-12-31. Status: draft, waiting for the owner's approval.

Reference mockup: board 3 of the owner's improvement proposals (2026-12-30). Where the mockup and this spec differ, this spec wins.

## Intent

"Intervalos" shows the interval's name while it sounds, so the owner can look for the notes on the real guitar. It cannot test the ear, because the answer is always on screen. This change adds a second mode that plays an interval, hides its name and checks the owner's answer.

It extends `2026-10-20-interval-practice-design.md`, which left out answer checking, scoring, an interval subset and the fretboard. Those non-goals still hold for the existing mode.

## Goals

1. A mode switch in "Intervalos": **Escuchar** (today's behavior, unchanged, the default) and **Adivinar**.
2. In "Adivinar": hear a pair, choose its name, get it checked, see it on the fretboard.
3. A choice of which intervals can come up, so the owner can start with a few.

## Non-goals

- Descending or simultaneous intervals.
- Progress saved across restarts. That is B.4; this mode only exposes its result in the same shape as the other practice tabs.
- Marking the answer on the fretboard.
- Any change to "Escuchar", its timer included.

## Owner decisions

1. This is the first of the four proposals to be built (2026-12-31).
2. The fretboard appears only after answering (2026-12-31).

## Behavior of "Adivinar"

- **Prompt:** the start note's name (`Nota de partida: A`) and `¿Qué intervalo es?`. The pair plays once when the round starts. "Repetir" plays it again at any time.
- **Answer:** one button per interval in the current set, with its Spanish name and short name (`Tercera mayor`, `M3`), from the smallest to the largest. One click answers; there is no "Comprobar".
- **After answering:**
  - The right option is marked right and a wrong choice is marked wrong, with the existing pill styles. All options lock.
  - The banner says `¡Correcto! De A a C# hay una tercera mayor (4 semitonos).` or `Incorrecto. Elegiste tercera menor. De A a C# hay una tercera mayor (4 semitonos).` It says `1 semitono` in the singular.
  - The fretboard appears below with both notes; the start note uses the root color.
  - After a wrong answer the app plays the chosen interval, pauses, and plays the right one, both from the same start note. "Repetir" then plays only the right one.
  - "Siguiente" becomes the primary button.
- **"Siguiente"** is only offered after answering, as in "Reconocer tríadas". It never repeats the same prompt twice in a row.
- **Score:** every answer counts once. `Aciertos: N de M` and `Racha: N` use the shared header. Mode, interval set, score and streak live in `App`: they survive tab changes, not restarts.
- **Before answering, nothing on screen gives the interval away:** no fretboard, arrival note or semitone count.

## Interval sets

Radio group "Intervalos que entran":

| Option | Semitones |
|---|---|
| Terceras y quinta | 3, 4, 7 |
| Segundas, terceras y justos | 1, 2, 3, 4, 5, 7, 12 |
| Los doce (default) | 1 to 12 |

Choosing a set starts a new round, and an unanswered round does not count. Switching modes also starts a new round.

## Fretboard

- 12 frets. The start note goes on the first string, from the lowest, where it falls on frets 1 to 9 and the arrival note fits on the same string or one of the next two, within 4 frets of it and on frets 1 to 12. All 144 prompts have such a place; a test sweeps them.
- The arrival note is spelled on the letter of its interval (from A, a major third is `C#`), with double accidentals where needed (from Db, a minor second is `Ebb`), as in the chord builder.
- "Etiquetas" applies to the two dots, so the sidebar shows it in this mode. The tritone is `#4` and `aug4`, matching its name "cuarta aumentada". "Trastes" stays hidden.

## Sound

Same timbre and timing as today. The player interface gains a way to play several pairs with a pause between them, and starting any sound still cuts the previous one. With no audio available, "Adivinar" is disabled, a note explains why, and "Escuchar" keeps working.

## Keyboard

Space repeats and → goes to the next round once answered. Answer buttons work with Tab and Enter. There are no number shortcuts, because twelve options do not fit the digit keys.

## Structure

- `src/core/intervalPractice.ts`: interval sets, prompt generation limited to a set, answer check, arrival spelling and fretboard placement, all pure.
- `src/ui/IntervalPractice.tsx`: the mode switch and today's mode. The new mode goes in its own component.
- `src/ui/audioPlayer.ts`: the sequence of pairs.
- `src/app/App.tsx` and `Sidebar.tsx`: state and the visibility of "Etiquetas".

## Testing

- Core: each set only yields its intervals, no immediate repeats, constant random sources, a placement and spelling sweep over the 144 prompts.
- UI: nothing reveals the answer before answering; right and wrong answers; each answer scores once; a set or mode change does not score; sound order after a miss; no-audio fallback; state kept across tabs; "Escuchar" tests stay unchanged.
- The Spanish guard covers the new mode before and after answering.
- Real browser check at 1280x800 and 900x600. The owner checks the sound, because agents cannot hear it.

## Builder's calls (owner may correct)

- "Escuchar" stays the default mode, and "Los doce" the default set.
- One click answers, without "Comprobar".
- The timer belongs to "Escuchar" only.
- Three fixed sets instead of twelve checkboxes.
