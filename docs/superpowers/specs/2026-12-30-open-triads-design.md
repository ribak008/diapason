# Open triads: design

Date: 2026-12-30. Status: draft, waiting for the owner's approval.

## 1. Intent and why

The owner's classes are on open triads with their two inversions. The app only knows closed triads on three adjacent strings, so there is nowhere to look the open shapes up or practise them.

## 2. Decisions

Agreed with the owner:

- Open triads go in "Tríadas" (reference) and "Marcar tríadas" (practice). "Reconocer tríadas" stays closed-only for now.

Proposed here, approved together with this spec:

- **Definition.** An open triad is the closed one with its middle note raised an octave. The bass note still names the inversion.
- **String sets.** The eight sets that skip exactly one string: 6-5-3, 6-4-3, 6-4-2, 5-4-2, 5-3-2, 5-3-1, 4-3-1, 4-2-1.
- **Reach.** Open shapes may span 6 frets counted inclusively; closed ones keep 5. With 5, set 5-3-2 has no root position for major chords and no second inversion for minor ones.
- **Default.** "Marcar tríadas" starts with closed triads only, as today. Open ones are switched on with a checkbox.

| Inversion | Notes, lowest string first | C major |
|---|---|---|
| Root position | root, fifth, third | C-G-E |
| First inversion | third, root, fifth | E-C-G |
| Second inversion | fifth, third, root | G-E-C |

## 3. Out of scope

Open triads in "Reconocer tríadas" and "Conducción de voces", sets that skip two or more strings, sevenths, sound in "Marcar tríadas", and saved progress (B.4).

## 4. "Tríadas" tab

- A new selector "Disposición" (`Cerrada`, `Abierta`; default `Cerrada`) sits before "Grupo de cuerdas".
- "Grupo de cuerdas" lists the four closed sets or the eight open ones. Changing the layout selects the first set of the new list.
- The board draws the three inversions as it does today: outline, tag, and star on the root position. The outline crosses the skipped string without a dot on it.
- Missing shapes: the existing line, with the reach of the layout (5 or 6 frets). When no shape exists on 24 frets either, the line does not suggest 24 frets.

## 5. "Marcar tríadas" tab

- A new checkbox group "Disposición" (`Cerradas`, `Abiertas`). At least one stays on, and a change applies to the next prompt, like the other groups.
- The closed "Grupo de cuerdas" shows while `Cerradas` is on. A second group, "Grupo de cuerdas (abiertas)", shows while `Abiertas` is on, with all eight sets enabled at first. Hidden groups keep their choices.
- With both layouts on, each prompt picks one of them with equal chance.
- An open prompt names its strings, because the root's string and the inversion do not determine the set (a root on string 5 can belong to several). A closed prompt says it is closed only when both layouts are on.
- Answering, "Comprobar", scoring, the streak, "Mostrar respuesta", the pink rings and the legend work as today. The answer must be on the prompt's strings, with the root on the prompt's string, anywhere in the visible frets.
- If the settings leave no possible prompt, "Siguiente" is disabled and a line explains why. This happens only with `Abiertas` alone, `Mayor con 5.ª bemol`, `Posición fundamental` and set 5-3-2 as the only choices.

## 6. Core (`src/core/practice.ts`, pure)

- `TriadLayout = 'closed' | 'open'`. `OPEN_TRIAD_STRING_SETS` holds the eight sets as triples of core string indexes, lowest first.
- The shape enumeration takes a triple of strings, a tone order and a maximum span, so both layouts share it. `triadShapes`, `chordTriadShapes` and their callers in voice leading keep their signatures and results; a new `openTriadShapes` covers the open layout.
- `PracticePrompt` gains `layout` and `strings`. `PracticeSettings` gains `layouts` (default `['closed']`) and `openStringSets` (default all eight).
- `triadVoicing` and `checkAnswer` read the layout and strings from the prompt.
- With only `closed` enabled, `generatePrompt` consumes the random source exactly as today, so existing prompts and tests do not change.
- "Reconocer tríadas" uses the default layouts and offers no control for them.

Saved progress (B.4) is being designed separately. If it stores one record per exercise, the record needs `layout` and `strings`.

## 7. Spanish copy (the owner should check this section)

- Tríadas: `Disposición`, `Cerrada`, `Abierta`; sets as `Cuerdas 6-5-3`.
- Marcar tríadas: `Disposición`, `Cerradas`, `Abiertas`, `Grupo de cuerdas (abiertas)`.
- Extra prompt line: `Tríada abierta en las cuerdas 5-4-2` or `Tríada cerrada en cuerdas seguidas`.
- Missing on 12 frets: `Sin forma de hasta 6 trastes para la primera inversión en los primeros 12 trastes. Prueba con 24 trastes.`
- Missing everywhere: `Sin forma de hasta 6 trastes para la posición fundamental en este grupo de cuerdas.`
- No possible prompt: `Con estos ajustes no hay ninguna tríada posible. Activa otro tipo de acorde, inversión o grupo de cuerdas.`

## 8. Findings

Computed with a throwaway script over 12 roots, 5 chord types, 3 inversions and 8 sets, with prompt roots on frets 0-11 and shapes within frets 0-12:

- 1125 of 1440 candidate prompts are playable with a reach of 6 frets, against 1039 with 5. None has two valid shapes on 12 frets.
- With 6 frets, the only combination of type, inversion and set with no shape is major with flat 5th, root position, on 5-3-2. Every other one has at least 7 of its 12 prompts.
- Every shape found has exactly the intervals of the definition; no wider voicing slips in.

## 9. Testing

- Core: the tone order and exact intervals of every open shape; the counts of section 8; `checkAnswer` accepts the generated answer and its octave copy on 24 frets, and rejects the closed shape, another string set and another inversion; every setting that has a prompt yields one, even with a constant random source; closed results are unchanged.
- UI: both "Disposición" controls, the string groups they show, the extra prompt line, the disabled "Siguiente" with its line, and no labels or root colour before checking.
- Real browser at 1280x800 and 900x600: tags and outlines on every open set, and the length of the settings area.
