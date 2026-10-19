# Spanish Interface: Design Spec

Date: 2026-10-19
Status: Draft for owner review. The Spanish copy in sections 4 and 5 needs the owner's check.
Parents: all earlier specs in this folder. Where this document disagrees with them about UI language, this one wins.
Branch: `feat/spanish-ui`, created from `feat/key-harmony`; stack order is `feat/ui-and-chord-tones` -> `feat/key-explorer` -> `feat/key-harmony` -> `feat/spanish-ui` (none merged to `main`).

## 1. Purpose

The owner studies in Spanish, so the whole interface must be in Spanish. Everything a person can see, read in the browser or hear through a screen reader changes language. Code, identifiers, comments, test names, commit messages and project documents stay in English (global rule: artifacts are English unless asked; here only the UI copy is requested in Spanish).

- **Success criteria:**
  1. No English word remains in any text rendered by the app, in any `aria-label`, or in `<html lang>` (which becomes `es`).
  2. Spanish is neutral and professional (tú form, no regional slang), with correct plural and agreement ("1 sostenido", "2 sostenidos", "1 bemol", "2 bemoles"; "Primera inversión").
  3. Note names, chord symbols, degree labels and interval names are unchanged: cifrado with letters (`C`, `G7`, `Am/C`, `F#`, `b3`, `#5`) and the owner's interval notation (`J`, `M`, `m`, `aug`, `dis`).
  4. All tests pass with the Spanish text asserted literally, so the tests verify what the person actually reads.

## 2. Decisions (owner, 2026-10-19)

| # | Decision | Reason |
|---|----------|--------|
| S1 | The whole UI is Spanish | Owner requirement |
| S2 | Note names stay as letters (cifrado): `C D E F G A B` | Owner choice; matches chords (`Am/C`) and the course |
| S3 | No translation framework or language switch | Single language; YAGNI. Text is edited in place, with small helpers for composed phrases |
| S4 | Neutral Spanish, tú form ("Haz clic") | Global rule: neutral/professional Spanish unless a regional variant is asked for |
| S5 | The fretboard is called "diapasón" in the UI | The owner's own word for it |
| S6 | Interval notation unchanged (`J`, `M`, `m`, `aug`, `dis`) and degree labels unchanged | Owner's notation; already Spanish-friendly |
| S7 | Identifiers and ids stay English (`'tonic'`, `'major'`, `'names'`); the UI maps them to Spanish labels | Code language rule; ids are not user text |

## 3. Scope

### In scope
`index.html` (`lang="es"`), every user-visible string and `aria-label` in `src/app` and `src/ui`, the user-facing prose that lives in core data (`src/core/harmony.ts` ideas, explanations and function names; `src/core/scales.ts` scale names; `src/core/keys.ts` key names), and every test that asserts those strings.

### Out of scope
Solfège names (Do Re Mi); a language switch; translating `docs/`, commit messages, comments or test names; developer-only error messages thrown by core (`Invalid fret...`, `Unknown scale...`), which stay English because users never see them; the brand name "Diapason".

## 4. Copy catalogue: interface

| Place | English today | Spanish |
|---|---|---|
| `index.html` | `lang="en"` | `lang="es"` |
| App tablist (aria-label) | Mode | Modo |
| Tab | Notes & scales | Notas y escalas |
| Tab | Chord detector | Detector de acordes |
| Tab | Key explorer | Explorador de tonalidad |
| Chord tab hint | Click a fret to set one note per string. Click left of the nut to cycle open, muted and unset. | Haz clic en un traste para fijar una nota por cuerda. Haz clic a la izquierda de la cejuela para alternar entre cuerda al aire, silenciada y sin definir. |
| Control | Root note | Nota raíz |
| Control | Scale | Escala |
| Option | Single note (no scale) | Una sola nota (sin escala) |
| Control | Labels | Etiquetas |
| Option | Note names | Nombres de notas |
| Option | Scale degrees | Grados de la escala |
| Option | Intervals | Intervalos |
| Control | Frets | Trastes |
| Chord panel (aria-label) | Detected chord | Acorde detectado |
| Inversion | Root position | Posición fundamental |
| Inversion | 1st inversion | Primera inversión |
| Inversion | 2nd inversion | Segunda inversión |
| Inversion | 3rd inversion | Tercera inversión |
| Inversion | Other bass note | Otra nota en el bajo |
| Empty state (2 or more notes) | No chord detected. These notes do not match a known chord. | No se detectó ningún acorde. Estas notas no forman un acorde conocido. |
| Empty state (fewer than 2 notes) | No chord detected. Set at least two different notes. | No se detectó ningún acorde. Marca al menos dos notas distintas. |
| Button | Clear voicing | Borrar digitación |
| Tone list (aria-label) | Tones of {name} | Notas de {name} |
| Circle (aria-label) | Circle of fifths | Círculo de quintas |
| Circle key (aria-label) | G major, 1 sharp | G mayor, 1 sostenido |
| Circle key, alternate | F# major, 6 sharps (also Gb major) | F# mayor, 6 sostenidos (también Gb mayor) |
| Circle key, none | C major, no sharps or flats | C mayor, sin alteraciones |
| Fretboard (aria-label) | Guitar fretboard | Diapasón de guitarra |
| Fretboard position | String 5 (B), fret 3 | Cuerda 5 (B), traste 3 |
| Fretboard open string | String 6 (E), open string | Cuerda 6 (E), al aire |
| Key panel (aria-label) | Key information | Información de la tonalidad |
| Key name | G major / E minor | G mayor / E menor |
| Alternate name | Also written as Gb major | También se escribe Gb mayor |
| Panel label | Signature | Armadura |
| Panel label | Notes | Notas |
| Panel label | Relative | Relativa |
| Panel label | IV (subdominant) | IV (subdominante) |
| Panel label | V (dominant) | V (dominante) |
| Signature, detail | 1 sharp: F# / 5 flats: Bb, Eb, Ab, Db, Gb / No sharps or flats | 1 sostenido: F# / 5 bemoles: Bb, Eb, Ab, Db, Gb / Sin alteraciones |
| Harmony section (aria-label) | Harmony of the key | Armonía de la tonalidad |
| Heading | Degrees | Grados |
| Table headers | Degree, Note, Interval, Function, Triad, Seventh | Grado, Nota, Intervalo, Función, Tríada, Séptima |
| Function | tonic / subdominant / dominant | Tónica / Subdominante / Dominante |
| Degree button (aria-label) | Degree V | Grado V |
| Triad button (aria-label) | V triad G | Tríada de V: G |
| Seventh button (aria-label) | V seventh G7 | Séptima de V: G7 |
| Ideas heading | Ideas on V | Ideas sobre V |
| Tends to | Tends to: I | Tiende a: I |
| Tends to, stable | Tends to: stable, stays home | Tiende a: estable, no necesita resolver |
| Chord detail (aria-label) | Chord detail | Detalle del acorde |
| Button | Back to the key | Volver a la tonalidad |
| Explanation heading and aria-label | What are IV and V for? | ¿Para qué sirven IV y V? |
| Explanation labels | Dominant (V). / Subdominant (IV). / Why the neighbours are close. | Dominante (V). / Subdominante (IV). / Por qué las tonalidades vecinas están cerca. |

Scale names (option labels): Major -> Mayor; Natural minor -> Menor natural; Harmonic minor -> Menor armónica; Melodic minor -> Menor melódica; Ionian -> Jónico; Dorian -> Dórico; Phrygian -> Frigio; Lydian -> Lidio; Mixolydian -> Mixolidio; Aeolian -> Eolio; Locrian -> Locrio; Major pentatonic -> Pentatónica mayor; Minor pentatonic -> Pentatónica menor; Blues -> Blues.

Composed phrases need helpers, not string concatenation with English parts: the key name is `{tonic} {mayor|menor}` (mode word after the note), the signature count has singular and plural forms (`sostenido/sostenidos`, `bemol/bemoles`), and the circle label is `{key name}, {signature}{ (también X mayor)}`.

## 5. Copy catalogue: theory text (the owner should check this section)

Terms used: sensible (leading tone), tónica, dominante, subdominante, tritono, dominante secundaria, semidisminuido, oncena, novena, modo menor paralelo, cadencia plagal, predominante, subtónica. Ordinals: 3.ª, 4.ª, 5.ª, 6.ª, 7.ª, 9.ª. The labels (`Imaj7`, `V7`, `#I°7`...) and the "tends to" lists (`vi, IV`) do not change.

### Ideas in major keys

| Label | Reason (Spanish) |
|---|---|
| Imaj7 | Añade la sensible sobre la tríada de tónica: un acorde de casa tranquilo, estable y con color de jazz. |
| I6 | Añade la 6.ª: un sonido dulce y resuelto para cerrar. |
| I7 | Una 7.ª menor convierte la tónica en la dominante de IV: color de blues que atrae hacia IV. |
| #I°7 | Acorde disminuido de paso entre I y ii: sus notas avanzan por grados conjuntos hacia ii. |
| ii7 | El color de subdominante más habitual; ii7 → V7 → I es una de las progresiones más comunes de la música tonal. |
| II7 | Dominante secundaria (el V de V): su tercera mayor es una nota cromática que sube hacia la raíz de V. |
| iii7 | Parecido a la tónica pero más suave que I; comparte notas con I y V. |
| III7 | Dominante secundaria (el V de vi): su tercera mayor es una nota cromática que sube hacia la raíz de vi. |
| IVmaj7 | Más suave que un IV simple; se aleja de casa. |
| IVmaj7#11 | La oncena de IV aparece como #11 y es una nota de la tonalidad, así que encaja sin chocar; una oncena natural chocaría con la tercera mayor. |
| iv | Prestado del modo menor paralelo: la 6.ª menor añade un color agridulce. |
| V7 | La tercera mayor y la 7.ª menor forman un tritono que quiere resolver (la 3.ª sube a la tónica, la 7.ª baja a la 3.ª de I): la atracción más fuerte hacia I. |
| Vsus4 | Suspende la 3.ª con la 4.ª; mantiene la tensión y luego resuelve en el V simple. |
| Vaug | Sube la 5.ª un semitono, y esta sube hacia la 3.ª de I: una dominante tensa y algo misteriosa. |
| V9 | Añade la 9.ª para una dominante más llena y de sonido más jazzístico. |
| vi7 | El acorde de la relativa menor: un sustituto de la tónica más suave y más triste. |
| VI7 | Dominante secundaria (el V de ii): su tercera mayor es una nota cromática que sube hacia la raíz de ii. |
| viim7b5 | Semidisminuido: contiene la sensible y el tritono, así que actúa como una dominante. |
| vii°7 | Séptima disminuida (una nota está prestada del modo menor paralelo): la dominante disfrazada, un V7b9 sin su fundamental. |

### Ideas in natural minor keys

| Label | Reason (Spanish) |
|---|---|
| im7 | El acorde de casa menor habitual, con un color suave. |
| im6 | Usa la 6.ª natural en lugar de la 6.ª menor: una tónica menor con sabor dórico. |
| iim7b5 | El predominante clásico en menor: ii semidisminuido → V7 → i. |
| IIImaj7 | La relativa mayor: una sección más luminosa dentro de la tonalidad menor. |
| III7 | Dominante secundaria (el V de VI): su 7.ª menor baja hacia la 3.ª de VI. |
| ivm7 | Color de subdominante; se aleja de i y regresa, o conduce a V. |
| IV7 | Un IV mayor con 7.ª menor, prestado del modo dórico (que tiene la 6.ª natural). |
| V7 | Sube la 7.ª un semitono (menor armónica): la nueva sensible sube hacia la tónica. |
| vm7 | El v de la menor natural: más suave, con menos atracción hacia i porque no tiene sensible. |
| VImaj7 | Un acorde mayor cálido dentro de la tonalidad menor. |
| VII7 | La dominante subtónica: diatónica a la tonalidad, más suave que V; conduce a III o de vuelta a i. |
| #vii°7 | Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i. |

### Explanations

- **Dominante (V):** "Crea tensión. Contiene la sensible (la 7.ª nota de la tonalidad; en menor, la 7.ª elevada) y, como V7, un tritono; ambos piden resolver a I. V → I suele ser el movimiento más fuerte y conclusivo."
- **Subdominante (IV):** "Se aleja suavemente de casa, sin la urgencia de V. IV → I (la cadencia plagal, o «amén») se siente como un regreso suave; IV → V prepara la llegada a la dominante."
- **Por qué las tonalidades vecinas están cerca (mayor):** "Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. V sube la 4.ª un semitono; IV baja la 7.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en I, IV y V."
- **Por qué las tonalidades vecinas están cerca (menor):** "Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. v sube la 6.ª un semitono; iv baja la 2.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en i, iv y v."
- **Nota solo para tonalidades menores:** "En menor natural el acorde v es menor y no tiene sensible, así que su atracción hacia i es débil (lo mismo vale para VII). Subir la 7.ª para formar un V mayor o un V7 devuelve la resolución fuerte."

## 6. Implementation approach

- Edit the text in place; keep identifiers in English. Core keeps ids (`'tonic'`, `'major'`); the UI maps them to Spanish with small lookup tables (function names, mode words). Core data that is itself user prose (`why`, explanations, scale `name`, `KeyInfo.name`) becomes Spanish.
- `keyText.ts` gains the Spanish signature wording with singular and plural forms; the circle, the fretboard and the explorer use helpers for composed labels (word order differs from English).
- Tests assert the literal Spanish text. Test names and code stay English. About 140 assertions across ten test files change; `harmony.test.ts`'s `toContain(...)` checks move to Spanish keywords (`sensible`, `plagal`, `seis de las siete notas`, `sube la 4.ª`, `baja la 7.ª`, `sube la 6.ª`, `baja la 2.ª`, `menor natural`).
- Strict TDD still applies: change the expectation to Spanish first, see it fail, then change the text.

## 7. Testing and verification

- Every existing behavior test keeps its meaning; only the strings change. New checks: `index.html` has `lang="es"`; a scan test fails if any known English UI word list (for example `Chord`, `Key explorer`, `Frets`, `sharp`, `flat`, `Tends to`, `Back to`) is found in the rendered text of the three tabs or in any `aria-label` of a rendered tab (a guard, not a translation check).
- The plural helper has explicit tests for 0, 1, 2 and 7 accidentals in both sharps and flats.
- Manual acceptance (owner): open each tab and read every text; report any wording to change.

## 8. Open items

1. Owner review of sections 4 and 5, especially the theory wording ("sensible", "semidisminuido", "oncena", "jazzístico", "no necesita resolver").
2. Four content questions from the harmony review are still open (double-sharp root names, minor-key numerals in the IV/V text, the "tends to iii" for `viim7b5`, and checking the ideas against the course); they can be answered together with this review.
3. Visual result still unseen by anyone; four stacked branches are unmerged.
