# Spanish Interface Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Translate every user-visible text of the app (tabs, labels, buttons, hints, empty states, accessible names, scale names, the 31 chord-idea reasons and the IV/V explanations) to neutral Spanish, keeping code, ids, comments and test names in English.

**Architecture:** No translation framework (single language): text is edited in place. Ids stay English (`'tonic'`, `'major'`, `'names'`); small lookup tables and helpers (`modeName`, plural-aware signature wording, function labels) map them to Spanish. Core data that is itself user prose (ideas, explanations, scale names, key names) becomes Spanish. Tests assert the literal Spanish text. A guard test fails if known English UI words reappear in any tab.

**Tech Stack:** TypeScript 7 (strict, `noUncheckedIndexedAccess`), React 19, Vite 8, Vitest 5, Testing Library, jsdom.

**Spec:** `docs/superpowers/specs/2026-10-19-spanish-ui-design.md` (sections 4 and 5 hold the approved Spanish copy; the tables below repeat it verbatim)

## Global Constraints

- Project root: `<project-root>`. Windows; run commands from the project root.
- **Code, identifiers, comments, test names, commit messages and docs stay in English.** Only text a person sees or hears (rendered text, `aria-label`s, option labels, `lang`) becomes Spanish. Developer-only error messages thrown by core (`Invalid fret...`, `Unknown scale...`, `Unknown chord quality...`) stay English.
- Spanish is neutral and professional (tú form: "Haz clic"), with correct agreement and plurals. Copy the Spanish text from this plan character for character; do not reword, correct or "improve" it (the owner reviews it).
- Note names, chord symbols (`maj7`, `m7b5`, `dim7`, `aug`, `sus4`), degree labels (`b3`, `#5`), interval names (`J5`, `M3`, `aug5`, `dis7`) and Roman numerals do NOT change. Brand name "Diapason" does not change.
- Strict TDD: first change the test expectations to the Spanish text and see them fail for the expected reason (the old English text), then change the source, then see them pass. Test command: `npx vitest run`.
- Baseline (verified 2026-10-19 on `feat/key-harmony` = `feat/spanish-ui` start): `npx vitest run` -> 20 files, 401 tests pass; `npx tsc --noEmit` exit 0; `npm run build` ok.
- Each task must leave the WHOLE suite green: update every test line that depends on the strings the task changes, in every test file, and only those.
- Git: work only on branch `feat/spanish-ui`; **every task ends with exactly one commit** with a conventional-commit subject (for example `feat(ui): translate ... to Spanish`), staging only the files the task lists. Never push (the controller pushes). Never add Co-Authored-By or AI attribution anywhere.
- Implementers do not edit this plan or its Progress log; the controller does. Do not use Engram.

## Review Focus

1. No English left in anything rendered in the three tabs, including every `aria-label`, option label and table header. (Task 4 guard test; Tasks 1-3 per surface)
2. Plural and agreement: `1 sostenido` / `2 sostenidos`, `1 bemol` / `2 bemoles` (not `bemols`), `Primera/Segunda/Tercera inversión`. (Task 1)
3. Word order of composed phrases: key name is `{nota} {mayor|menor}` ("G mayor"); string label is `Cuerda 5 (B), traste 3`; circle label `G mayor, 1 sostenido (también ... mayor)`. (Tasks 1 and 2)
4. Identifiers and values did not change: `value="names"`, scale ids, quality ids, CSS classes, `role` attributes, degree/interval codes. (all tasks; existing behavior tests keep meaning)
5. `<html lang>` is `es`. (Task 4)

---

## File Structure

| File | Action | Responsibility |
|------|--------|----------------|
| `src/core/keys.ts` | modify | `modeName`, Spanish key name |
| `src/core/keys.test.ts` | modify | Spanish names, `modeName` test |
| `src/ui/keyText.ts` / `.test.ts` | modify | plural-aware Spanish signature wording |
| `src/ui/CircleOfFifths.tsx` / `.test.tsx` | modify | Spanish accessible names |
| `src/ui/KeyExplorer.tsx` / `.test.tsx` | modify | key labels (Task 1), rest of the panel (Task 3) |
| `src/core/scales.ts` | modify | Spanish scale names |
| `src/core/scales.test.ts` | modify | scale-name test |
| `src/app/App.tsx` / `.test.tsx` | modify | tabs, hint |
| `src/ui/Controls.tsx` / `.test.tsx` | modify | labels and options |
| `src/ui/ChordPanel.tsx` / `.test.tsx` | modify | inversions, empty states, button |
| `src/ui/ToneList.tsx` / `.test.tsx` | modify | accessible name |
| `src/ui/Fretboard.tsx` / `.test.tsx` | modify | accessible names |
| `src/core/harmony.ts` / `.test.ts` | modify | ideas and explanations in Spanish |
| `index.html` | modify | `lang="es"` |
| `src/app/spanish.test.tsx` | create | guard: no English UI words in any tab |
| `src/app/index-html.test.ts` | create | `lang="es"` check |

Task order matters: 1 -> 2 -> 3 -> 4 (Task 5 is the controller's verification and review).

---

### Task 1: Key names, signature wording and the circle

**Files:**
- Modify: `src/core/keys.ts`, `src/core/keys.test.ts`
- Modify: `src/ui/keyText.ts`, `src/ui/keyText.test.ts`
- Modify: `src/ui/CircleOfFifths.tsx`, `src/ui/CircleOfFifths.test.tsx`
- Modify: `src/ui/KeyExplorer.tsx` (only `keyLabel` and the "also written as" line), `src/ui/KeyExplorer.test.tsx`, `src/app/App.test.tsx` (only the lines that use key names or circle labels)

**Interfaces:**
- Produces (used by Tasks 2-4):

```ts
// keys.ts
export function modeName(mode: KeyMode): string;   // 'major' -> 'mayor', 'minor' -> 'menor'
// KeyInfo.name is now `${tonic} ${modeName(mode)}`, e.g. "G mayor", "E menor"
// keyText.ts
export function signatureCount(signature: KeySignature): string;   // "sin alteraciones" | "1 sostenido" | "2 sostenidos" | "1 bemol" | "5 bemoles"
export function signatureDetail(signature: KeySignature): string;  // "Sin alteraciones" | "1 sostenido: F#" | "5 bemoles: Bb, Eb, Ab, Db, Gb"
```

- [ ] **Step 1: Update the tests to Spanish and add the new ones (they must fail)**

`src/core/keys.test.ts`: change `expect(g.name).toBe('G major')` to `'G mayor'` and `expect(eMinor.name).toBe('E minor')` to `'E menor'`; import `modeName` from `./keys`; append:

```ts
describe('modeName', () => {
  it('names the two modes in Spanish', () => {
    expect(modeName('major')).toBe('mayor');
    expect(modeName('minor')).toBe('menor');
  });
});
```
(Ids such as `KeyMode`, `'major'` and `'minor'` in the code and in test names stay English.)

`src/ui/keyText.test.ts`: replace the whole expected-text tables with:

```ts
describe('signatureCount', () => {
  it.each([
    [0, 'sin alteraciones'],
    [1, '1 sostenido'],
    [4, '4 sostenidos'],
    [7, '5 bemoles'],
    [11, '1 bemol'],
  ])('position %i -> %s', (position, expected) => {
    expect(signatureCount(sig(position))).toBe(expected);
  });
});

describe('signatureDetail', () => {
  it('adds the accidentals', () => {
    expect(signatureDetail(sig(1))).toBe('1 sostenido: F#');
    expect(signatureDetail(sig(11))).toBe('1 bemol: Bb');
    expect(signatureDetail(sig(7))).toBe('5 bemoles: Bb, Eb, Ab, Db, Gb');
  });
  it('capitalizes the empty signature', () => {
    expect(signatureDetail(sig(0))).toBe('Sin alteraciones');
  });
  it('uses the right plural for every count of sharps and flats', () => {
    expect([2, 3, 6].map((p) => signatureCount(sig(p)))).toEqual([
      '2 sostenidos',
      '3 sostenidos',
      '6 sostenidos',
    ]);
    expect([8, 9, 10].map((p) => signatureCount(sig(p)))).toEqual([
      '4 bemoles',
      '3 bemoles',
      '2 bemoles',
    ]);
  });
});
```
(keep the existing `sig` helper and imports).

`src/ui/CircleOfFifths.test.tsx`: replace each English accessible name with the Spanish one, everywhere it appears:
`'C major, no sharps or flats'` -> `'C mayor, sin alteraciones'`; `'G major, 1 sharp'` -> `'G mayor, 1 sostenido'`; `'E minor, 1 sharp'` -> `'E menor, 1 sostenido'`; `'F major, 1 flat'` -> `'F mayor, 1 bemol'`; `'F# major, 6 sharps (also Gb major)'` -> `'F# mayor, 6 sostenidos (también Gb mayor)'`; `'Db major, 5 flats (also C# major)'` -> `'Db mayor, 5 bemoles (también C# mayor)'`; `'Bb minor, 5 flats (also A# minor)'` -> `'Bb menor, 5 bemoles (también A# menor)'`; `'D major, 2 sharps'` -> `'D mayor, 2 sostenidos'`; `'A major, 3 sharps'` -> `'A mayor, 3 sostenidos'`. Add this test inside the `describe`:

```tsx
  it('names the whole circle in Spanish', () => {
    const { getByLabelText } = render(<CircleOfFifths selected={C_MAJOR} onSelect={() => {}} />);
    expect(getByLabelText('Círculo de quintas')).toBeTruthy();
  });
```

`src/ui/KeyExplorer.test.tsx` and `src/app/App.test.tsx`: update ONLY the assertions that contain a key name, a signature phrase or a circle label (leave every other English string for Tasks 2 and 3): `'G major'` -> `'G mayor'`, `'E minor'` -> `'E menor'`, `'C major'` -> `'C mayor'`, `'D major'` -> `'D mayor'`, `'A minor'` -> `'A menor'`, `'B minor'` -> `'B menor'`, `'F# major'` -> `'F# mayor'`, `'C# major'` -> `'C# mayor'`, `'B major'` -> `'B mayor'`, `'Gb major'` -> `'Gb mayor'`, `'Ab major'` -> `'Ab mayor'`, `'1 sharp: F#'` -> `'1 sostenido: F#'`, `'Also written as Gb major'` -> `'También se escribe Gb mayor'`, and every `getByLabelText('G major, 1 sharp')` / `'E minor, 1 sharp'` -> `'G mayor, 1 sostenido'` / `'E menor, 1 sostenido'`.

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/core/keys.test.ts src/ui/keyText.test.ts src/ui/CircleOfFifths.test.tsx src/ui/KeyExplorer.test.tsx src/app/App.test.tsx`
Expected: FAIL: `modeName` is not exported; the old English text no longer matches the Spanish expectations.

- [ ] **Step 3: Implement**

`src/core/keys.ts`: add and use

```ts
/** Spanish word for a mode, placed after the tonic: "G mayor", "E menor". */
export function modeName(mode: KeyMode): string {
  return mode === 'major' ? 'mayor' : 'menor';
}
```
and in `getKey` set `name: \`${tonic} ${modeName(mode)}\``.

`src/ui/keyText.ts` (replace the file):

```ts
import { KeySignature } from '../core/keys';

const NOUNS = {
  sharps: ['sostenido', 'sostenidos'],
  flats: ['bemol', 'bemoles'],
} as const;

/** "sin alteraciones", "1 sostenido", "2 sostenidos", "1 bemol", "5 bemoles". */
export function signatureCount(signature: KeySignature): string {
  if (signature.count === 0) return 'sin alteraciones';
  const [singular, plural] = NOUNS[signature.type === 'sharps' ? 'sharps' : 'flats'];
  return `${signature.count} ${signature.count === 1 ? singular : plural}`;
}

/** Count plus the accidentals, e.g. "1 sostenido: F#". */
export function signatureDetail(signature: KeySignature): string {
  if (signature.count === 0) return 'Sin alteraciones';
  return `${signatureCount(signature)}: ${signature.accidentals.join(', ')}`;
}
```

`src/ui/CircleOfFifths.tsx`: import `modeName` from `../core/keys`; in `ariaLabel` use `const also = key.alternateName ? \` (también ${key.alternateName} ${modeName(mode)})\` : '';`; change the svg `aria-label` to `"Círculo de quintas"`.

`src/ui/KeyExplorer.tsx`: import `modeName` from `../core/keys`; `const keyLabel = (ref: KeyRef) => \`${ref.tonic} ${modeName(ref.mode)}\`;` and the line `Also written as {key.alternateName} {selection.mode}` becomes `También se escribe {key.alternateName} {modeName(selection.mode)}`. Do not touch any other string in this file yet.

- [ ] **Step 4: Run to verify pass**

Run: the focused command above, then `npx vitest run` and `npx tsc --noEmit`.
Expected: PASS; tsc exit 0. The whole suite must be green.

- [ ] **Step 5: Commit**

```bash
git add src/core/keys.ts src/core/keys.test.ts src/ui/keyText.ts src/ui/keyText.test.ts src/ui/CircleOfFifths.tsx src/ui/CircleOfFifths.test.tsx src/ui/KeyExplorer.tsx src/ui/KeyExplorer.test.tsx src/app/App.test.tsx
git commit -m "feat(ui): translate key names, signatures and the circle to Spanish"
```

---

### Task 2: Detector, notes tab and common controls

**Files:**
- Modify: `src/app/App.tsx`, `src/app/App.test.tsx`
- Modify: `src/ui/Controls.tsx`, `src/ui/Controls.test.tsx`
- Modify: `src/ui/ChordPanel.tsx`, `src/ui/ChordPanel.test.tsx`
- Modify: `src/ui/ToneList.tsx`, `src/ui/ToneList.test.tsx`
- Modify: `src/ui/Fretboard.tsx`, `src/ui/Fretboard.test.tsx`
- Modify: `src/core/scales.ts`, `src/core/scales.test.ts`

**Interfaces:** no new exports. Texts to apply (exact):

| Where | English today | Spanish |
|---|---|---|
| `App.tsx` tablist `aria-label` | Mode | Modo |
| `App.tsx` tab | Notes &amp; scales | Notas y escalas |
| `App.tsx` tab | Chord detector | Detector de acordes |
| `App.tsx` tab | Key explorer | Explorador de tonalidad |
| `App.tsx` hint | Click a fret to set one note per string. Click left of the nut to cycle open, muted and unset. | Haz clic en un traste para fijar una nota por cuerda. Haz clic a la izquierda de la cejuela para alternar entre cuerda al aire, silenciada y sin definir. |
| `Controls.tsx` label | Root note | Nota raíz |
| `Controls.tsx` label | Scale | Escala |
| `Controls.tsx` option (value `""`) | Single note (no scale) | Una sola nota (sin escala) |
| `Controls.tsx` label | Labels | Etiquetas |
| `Controls.tsx` option (value `names`) | Note names | Nombres de notas |
| `Controls.tsx` option (value `degrees`) | Scale degrees | Grados de la escala |
| `Controls.tsx` option (value `intervals`) | Intervals | Intervalos |
| `Controls.tsx` label | Frets | Trastes |
| `ChordPanel.tsx` section `aria-label` | Detected chord | Acorde detectado |
| `ChordPanel.tsx` INVERSION_LABELS | Root position / 1st inversion / 2nd inversion / 3rd inversion / Other bass note | Posición fundamental / Primera inversión / Segunda inversión / Tercera inversión / Otra nota en el bajo |
| `ChordPanel.tsx` empty (2+ notes) | No chord detected. These notes do not match a known chord. | No se detectó ningún acorde. Estas notas no forman un acorde conocido. |
| `ChordPanel.tsx` empty (<2 notes) | No chord detected. Set at least two different notes. | No se detectó ningún acorde. Marca al menos dos notas distintas. |
| `ChordPanel.tsx` button | Clear voicing | Borrar digitación |
| `ToneList.tsx` `aria-label` | Tones of {name} | Notas de {name} |
| `Fretboard.tsx` svg `aria-label` | Guitar fretboard | Diapasón de guitarra |
| `Fretboard.tsx` position | String 5 (B), fret 3 | Cuerda 5 (B), traste 3 |
| `Fretboard.tsx` open string | String 6 (E), open string | Cuerda 6 (E), al aire |
| `scales.ts` names | Major, Natural minor, Harmonic minor, Melodic minor, Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian, Locrian, Major pentatonic, Minor pentatonic, Blues | Mayor, Menor natural, Menor armónica, Menor melódica, Jónico, Dórico, Frigio, Lidio, Mixolidio, Eolio, Locrio, Pentatónica mayor, Pentatónica menor, Blues |

The fretboard helper becomes:

```ts
function hitLabel(string: number, fret: number): string {
  const base = `Cuerda ${string + 1} (${stringName(string)})`;
  return fret === 0 ? `${base}, al aire` : `${base}, traste ${fret}`;
}
```

Scale ids, select values, `role` attributes, class names and test names do NOT change.

- [ ] **Step 1: Update the tests to Spanish and add the scale-name test (they must fail)**

In every test file listed above, replace each assertion literal with its Spanish text from the table (mapping for the literals the tests use): `'Frets'` -> `'Trastes'`; `'Root note'` -> `'Nota raíz'`; `'Scale'` -> `'Escala'`; `'Labels'` -> `'Etiquetas'`; `{ name: 'Chord detector' }` -> `{ name: 'Detector de acordes' }`; `{ name: 'Notes & scales' }` -> `{ name: 'Notas y escalas' }`; `{ name: 'Key explorer' }` -> `{ name: 'Explorador de tonalidad' }`; `String N (X), fret F` -> `Cuerda N (X), traste F`; `String N (X), open string` -> `Cuerda N (X), al aire`; `{ name: 'Clear voicing' }` -> `{ name: 'Borrar digitación' }`; `/No chord detected/` -> `/No se detectó ningún acorde/`; `'1st inversion'` -> `'Primera inversión'`; `'Tones of Gaug'` -> `'Notas de Gaug'`; the hint assertion text -> the Spanish hint above; the "do not match" assertion -> `/Estas notas no forman un acorde conocido/`. Leave test NAMES (the `it('...')` titles) in English. Do not touch strings that belong to Task 3 (`Degree V`, `V triad G`, `Tends to`, `Back to the key`, explanation keywords).

Append to `src/core/scales.test.ts` (add `SCALES` to its import if missing):

```ts
describe('scale names', () => {
  it('are in Spanish, in the same order as the ids', () => {
    expect(SCALES.map((s) => [s.id, s.name])).toEqual([
      ['major', 'Mayor'],
      ['natural-minor', 'Menor natural'],
      ['harmonic-minor', 'Menor armónica'],
      ['melodic-minor', 'Menor melódica'],
      ['ionian', 'Jónico'],
      ['dorian', 'Dórico'],
      ['phrygian', 'Frigio'],
      ['lydian', 'Lidio'],
      ['mixolydian', 'Mixolidio'],
      ['aeolian', 'Eolio'],
      ['locrian', 'Locrio'],
      ['major-pentatonic', 'Pentatónica mayor'],
      ['minor-pentatonic', 'Pentatónica menor'],
      ['blues', 'Blues'],
    ]);
  });
});
```

In `src/ui/Controls.test.tsx` add inside the first `describe`:

```tsx
  it('shows the Spanish option labels for the labels control', () => {
    const { getByLabelText } = render(
      <TheoryControls
        root={0}
        onRootChange={() => {}}
        scaleId=""
        onScaleChange={() => {}}
        mode="names"
        onModeChange={() => {}}
      />,
    );
    const texts = (label: string) =>
      [...getByLabelText(label).querySelectorAll('option')].map((o) => o.textContent);
    expect(texts('Etiquetas')).toEqual(['Nombres de notas', 'Grados de la escala', 'Intervalos']);
    expect(texts('Escala')[0]).toBe('Una sola nota (sin escala)');
    expect(texts('Escala')).toContain('Menor armónica');
  });
```

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/App.test.tsx src/ui/Controls.test.tsx src/ui/ChordPanel.test.tsx src/ui/ToneList.test.tsx src/ui/Fretboard.test.tsx src/core/scales.test.ts`
Expected: FAIL (the source still renders the English text).

- [ ] **Step 3: Implement**

Apply the table above to `App.tsx`, `Controls.tsx`, `ChordPanel.tsx`, `ToneList.tsx`, `Fretboard.tsx` (including the `hitLabel` helper) and the `name` fields of `scales.ts`. Change nothing else.

- [ ] **Step 4: Run to verify pass**

Run: the focused command above, then `npx vitest run`, `npx tsc --noEmit`, `npm run build`.
Expected: the whole suite passes; tsc exit 0; build ok.

- [ ] **Step 5: Commit**

```bash
git add src/app/App.tsx src/app/App.test.tsx src/ui/Controls.tsx src/ui/Controls.test.tsx src/ui/ChordPanel.tsx src/ui/ChordPanel.test.tsx src/ui/ToneList.tsx src/ui/ToneList.test.tsx src/ui/Fretboard.tsx src/ui/Fretboard.test.tsx src/core/scales.ts src/core/scales.test.ts
git commit -m "feat(ui): translate the detector, notes tab and controls to Spanish"
```

---

### Task 3: Key explorer harmony section and theory prose

**Files:**
- Modify: `src/ui/KeyExplorer.tsx`, `src/ui/KeyExplorer.test.tsx`
- Modify: `src/core/harmony.ts`, `src/core/harmony.test.ts`
- Modify: `src/app/App.test.tsx` (only the lines that use harmony strings)

**Interfaces:** the exported shapes do not change. In `KeyExplorer.tsx` add

```ts
const FUNCTION_LABELS: Readonly<Record<HarmonicFunction, string>> = {
  tonic: 'Tónica',
  subdominant: 'Subdominante',
  dominant: 'Dominante',
};
```
(import the `HarmonicFunction` type from `../core/harmony`) and print `FUNCTION_LABELS[d.function]` in the Function column. `getDegrees(...).function` keeps its English ids.

Texts to apply in `KeyExplorer.tsx` (exact):

| Where | English today | Spanish |
|---|---|---|
| key panel `aria-label` | Key information | Información de la tonalidad |
| `dt` | Signature | Armadura |
| `dt` | Notes | Notas |
| `dt` | Relative | Relativa |
| `dt` | IV (subdominant) | IV (subdominante) |
| `dt` | V (dominant) | V (dominante) |
| harmony section `aria-label` | Harmony of the key | Armonía de la tonalidad |
| `h3` | Degrees | Grados |
| table headers | Degree, Note, Interval, Function, Triad, Seventh | Grado, Nota, Intervalo, Función, Tríada, Séptima |
| degree button `aria-label` | Degree {numeral} | Grado {numeral} |
| triad button `aria-label` | {numeral} triad {name} | Tríada de {numeral}: {name} |
| seventh button `aria-label` | {numeral} seventh {name} | Séptima de {numeral}: {name} |
| ideas `h3` | Ideas on {numeral} | Ideas sobre {numeral} |
| tends line | Tends to: {value} | Tiende a: {value} |
| tends fallback | stable, stays home | estable, no necesita resolver |
| chord detail `aria-label` | Chord detail | Detalle del acorde |
| button | Back to the key | Volver a la tonalidad |
| explanation `aria-label` and `h3` | What are IV and V for? | ¿Para qué sirven IV y V? |
| explanation labels (`strong`) | Dominant (V). / Subdominant (IV). / Why the neighbours are close. | Dominante (V). / Subdominante (IV). / Por qué las tonalidades vecinas están cerca. |

Texts to apply in `harmony.ts`: the `why` of every idea, by `id` (exact). The `label`, `tendsTo`, `degree`, `rootShift`, `quality` and `id` fields do NOT change.

| id | why (Spanish) |
|---|---|
| major-1-maj7 | Añade la sensible sobre la tríada de tónica: un acorde de casa tranquilo, estable y con color de jazz. |
| major-1-6 | Añade la 6.ª: un sonido dulce y resuelto para cerrar. |
| major-1-7 | Una 7.ª menor convierte la tónica en la dominante de IV: color de blues que atrae hacia IV. |
| major-1-passing-dim7 | Acorde disminuido de paso entre I y ii: sus notas avanzan por grados conjuntos hacia ii. |
| major-2-m7 | El color de subdominante más habitual; ii7 → V7 → I es una de las progresiones más comunes de la música tonal. |
| major-2-7 | Dominante secundaria (el V de V): su tercera mayor es una nota cromática que sube hacia la raíz de V. |
| major-3-m7 | Parecido a la tónica pero más suave que I; comparte notas con I y V. |
| major-3-7 | Dominante secundaria (el V de vi): su tercera mayor es una nota cromática que sube hacia la raíz de vi. |
| major-4-maj7 | Más suave que un IV simple; se aleja de casa. |
| major-4-maj7-s11 | La oncena de IV aparece como #11 y es una nota de la tonalidad, así que encaja sin chocar; una oncena natural chocaría con la tercera mayor. |
| major-4-minor | Prestado del modo menor paralelo: la 6.ª menor añade un color agridulce. |
| major-5-7 | La tercera mayor y la 7.ª menor forman un tritono que quiere resolver (la 3.ª sube a la tónica, la 7.ª baja a la 3.ª de I): la atracción más fuerte hacia I. |
| major-5-sus4 | Suspende la 3.ª con la 4.ª; mantiene la tensión y luego resuelve en el V simple. |
| major-5-aug | Sube la 5.ª un semitono, y esta sube hacia la 3.ª de I: una dominante tensa y algo misteriosa. |
| major-5-9 | Añade la 9.ª para una dominante más llena y de sonido más jazzístico. |
| major-6-m7 | El acorde de la relativa menor: un sustituto de la tónica más suave y más triste. |
| major-6-7 | Dominante secundaria (el V de ii): su tercera mayor es una nota cromática que sube hacia la raíz de ii. |
| major-7-m7b5 | Semidisminuido: contiene la sensible y el tritono, así que actúa como una dominante. |
| major-7-dim7 | Séptima disminuida (una nota está prestada del modo menor paralelo): la dominante disfrazada, un V7b9 sin su fundamental. |
| minor-1-m7 | El acorde de casa menor habitual, con un color suave. |
| minor-1-m6 | Usa la 6.ª natural en lugar de la 6.ª menor: una tónica menor con sabor dórico. |
| minor-2-m7b5 | El predominante clásico en menor: ii semidisminuido → V7 → i. |
| minor-3-maj7 | La relativa mayor: una sección más luminosa dentro de la tonalidad menor. |
| minor-3-7 | Dominante secundaria (el V de VI): su 7.ª menor baja hacia la 3.ª de VI. |
| minor-4-m7 | Color de subdominante; se aleja de i y regresa, o conduce a V. |
| minor-4-7 | Un IV mayor con 7.ª menor, prestado del modo dórico (que tiene la 6.ª natural). |
| minor-5-7 | Sube la 7.ª un semitono (menor armónica): la nueva sensible sube hacia la tónica. |
| minor-5-m7 | El v de la menor natural: más suave, con menos atracción hacia i porque no tiene sensible. |
| minor-6-maj7 | Un acorde mayor cálido dentro de la tonalidad menor. |
| minor-7-7 | La dominante subtónica: diatónica a la tonalidad, más suave que V; conduce a III o de vuelta a i. |
| minor-7-leading-dim7 | Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i. |

Explanation strings in `harmony.ts` (exact):
- `SHARED_EXPLANATION.dominant`: `Crea tensión. Contiene la sensible (la 7.ª nota de la tonalidad; en menor, la 7.ª elevada) y, como V7, un tritono; ambos piden resolver a I. V → I suele ser el movimiento más fuerte y conclusivo.`
- `SHARED_EXPLANATION.subdominant`: `Se aleja suavemente de casa, sin la urgencia de V. IV → I (la cadencia plagal, o «amén») se siente como un regreso suave; IV → V prepara la llegada a la dominante.`
- `NEIGHBOURS.major`: `Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. V sube la 4.ª un semitono; IV baja la 7.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en I, IV y V.`
- `NEIGHBOURS.minor`: `Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. v sube la 6.ª un semitono; iv baja la 2.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en i, iv y v.`
- `MINOR_ADDITION`: `En menor natural el acorde v es menor y no tiene sensible, así que su atracción hacia i es débil (lo mismo vale para VII). Subir la 7.ª para formar un V mayor o un V7 devuelve la resolución fuerte.`

- [ ] **Step 1: Update the tests to Spanish and add new ones (they must fail)**

`src/ui/KeyExplorer.test.tsx` (the remaining English): `'Degree V'` -> `'Grado V'`; `'Degree I'` -> `'Grado I'`; `'Degree ii°'` -> `'Grado ii°'`; `'V triad G'` -> `'Tríada de V: G'`; `'V seventh G7'` -> `'Séptima de V: G7'`; `'vii° triad Bdim'` -> `'Tríada de vii°: Bdim'`; `'vii° seventh Bm7b5'` -> `'Séptima de vii°: Bm7b5'`; `'VII seventh G7'` -> `'Séptima de VII: G7'`; `'ii triad Dm'` -> `'Tríada de ii: Dm'`; `'vii° triad E#dim'` -> `'Tríada de vii°: E#dim'`; `'V triad D'` -> `'Tríada de V: D'`; `'Tends to: I'` -> `'Tiende a: I'`; `'Tends to: stable, stays home'` -> `'Tiende a: estable, no necesita resolver'`; `{ name: 'Back to the key' }` -> `{ name: 'Volver a la tonalidad' }`; explanation keyword checks: `'leading tone'` -> `'sensible'`, `'plagal'` stays `'plagal'`, `'six of the seven notes'` -> `'seis de las siete notas'`, `'natural minor'` -> `'menor natural'`. Add:

```tsx
  it('prints the function column in Spanish', () => {
    const { container } = renderExplorer();
    const functions = [...container.querySelectorAll('.degree-function')].map((c) => c.textContent);
    expect(functions).toEqual([
      'Tónica',
      'Subdominante',
      'Tónica',
      'Subdominante',
      'Dominante',
      'Tónica',
      'Dominante',
    ]);
  });
```
`src/app/App.test.tsx`: `getByLabelText('Degree V')` -> `getByLabelText('Grado V')` (the `{ name: 'Vaug Gaug' }` query does not change).

`src/core/harmony.test.ts`: update the explanation checks: dominant contains `'sensible'` in both modes and the minor/shared text contains `'7.ª elevada'`; major `neighbours` contains `'sube la 4.ª'`, `'baja la 7.ª'`, `'seis de las siete notas'`; minor contains `'sube la 6.ª'`, `'baja la 2.ª'`, `'seis de las siete notas'`; subdominant contains `'plagal'`; `explanationFor('minor').minorAddition` contains `'menor natural'`. Add an exact-text test for the ideas:

```ts
const WHY_ES: ReadonlyArray<readonly [string, string]> = [
  ['major-1-maj7', 'Añade la sensible sobre la tríada de tónica: un acorde de casa tranquilo, estable y con color de jazz.'],
  ['major-5-7', 'La tercera mayor y la 7.ª menor forman un tritono que quiere resolver (la 3.ª sube a la tónica, la 7.ª baja a la 3.ª de I): la atracción más fuerte hacia I.'],
  ['major-5-aug', 'Sube la 5.ª un semitono, y esta sube hacia la 3.ª de I: una dominante tensa y algo misteriosa.'],
  ['minor-5-7', 'Sube la 7.ª un semitono (menor armónica): la nueva sensible sube hacia la tónica.'],
  ['minor-7-leading-dim7', 'Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i.'],
];

describe('ideas in Spanish', () => {
  it('keep the approved reasons', () => {
    const all = [...MODES.flatMap((mode) => getDegrees(0, mode).flatMap((d) => d.ideas))];
    for (const [id, why] of WHY_ES) expect(all.find((i) => i.id === id)?.why).toBe(why);
  });

  it('contain no English reason words', () => {
    const english = /\b(the|and|with|chord|adds|raises|leading tone|borrowed|softer|secondary)\b/i;
    for (const mode of MODES) {
      for (const idea of getDegrees(0, mode).flatMap((d) => d.ideas)) {
        expect(idea.why, idea.id).not.toMatch(english);
      }
    }
  });
});
```
(`MODES`, `getDegrees` are already in scope in that file; do not change test names elsewhere.)

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/ui/KeyExplorer.test.tsx src/core/harmony.test.ts src/app/App.test.tsx`
Expected: FAIL (English text still rendered/returned).

- [ ] **Step 3: Implement**

Apply the `KeyExplorer.tsx` table (and `FUNCTION_LABELS`), then replace each idea's `why` by `id` and the five explanation strings in `harmony.ts` with the exact text above. Change nothing else (no ids, labels, `tendsTo`, numerals, degrees or developer error messages).

- [ ] **Step 4: Run to verify pass**

Run: the focused command, then `npx vitest run`, `npx tsc --noEmit`, `npm run build`.
Expected: the whole suite passes; tsc exit 0; build ok.

- [ ] **Step 5: Commit**

```bash
git add src/ui/KeyExplorer.tsx src/ui/KeyExplorer.test.tsx src/core/harmony.ts src/core/harmony.test.ts src/app/App.test.tsx
git commit -m "feat(ui): translate the key harmony section and theory text to Spanish"
```

---

### Task 4: Language attribute and the no-English guard

**Files:**
- Modify: `index.html`
- Create: `src/app/index-html.test.ts`
- Create: `src/app/spanish.test.tsx`

- [ ] **Step 1: Write the failing tests**

`src/app/index-html.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import html from '../../index.html?raw';

describe('index.html', () => {
  it('declares Spanish as the page language', () => {
    expect(html).toContain('<html lang="es">');
  });
});
```

`src/app/spanish.test.tsx`:

```tsx
// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from './App';

afterEach(cleanup);

/** Whole English words that must never appear in what a person reads or hears. */
const ENGLISH =
  /\b(chord|explorer|scales?|notes|frets?|string|open|degrees?|triad|seventh|signature|relative|sharps?|flats?|major|minor|tends?|back to|detected|root|labels|intervals|circle|harmony|click|stable|clear|voicing|the|and|with|of|for|why|what|are|neighbours)\b/i;

function readableText(container: HTMLElement): string[] {
  const texts = [container.textContent ?? ''];
  container.querySelectorAll('[aria-label]').forEach((el) => {
    texts.push(el.getAttribute('aria-label') ?? '');
  });
  return texts;
}

function expectNoEnglish(container: HTMLElement, where: string) {
  for (const text of readableText(container)) {
    expect(text, where).not.toMatch(ENGLISH);
  }
}

describe('the interface is in Spanish', () => {
  it('has no English words in the notes and scales tab', () => {
    const { container } = render(<App />);
    expectNoEnglish(container, 'notes tab');
  });

  it('has no English words in the chord detector, empty and with a chord', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Detector de acordes' }));
    expectNoEnglish(container, 'chord tab (empty)');
    fireEvent.click(getByLabelText('Cuerda 2 (A), traste 3'));
    fireEvent.click(getByLabelText('Cuerda 3 (D), traste 2'));
    fireEvent.click(getByLabelText('Cuerda 4 (G), al aire'));
    expectNoEnglish(container, 'chord tab (with notes)');
  });

  it('has no English words in the key explorer, major and minor, with a chord chosen', () => {
    const { container, getByRole, getByLabelText } = render(<App />);
    fireEvent.click(getByRole('tab', { name: 'Explorador de tonalidad' }));
    expectNoEnglish(container, 'explorer, C major');
    fireEvent.click(getByLabelText('Grado V'));
    expectNoEnglish(container, 'explorer, degree V');
    fireEvent.click(getByRole('button', { name: 'Vaug Gaug' }));
    expectNoEnglish(container, 'explorer, chord chosen');
    fireEvent.click(getByLabelText('E menor, 1 sostenido'));
    expectNoEnglish(container, 'explorer, E minor');
    fireEvent.click(getByLabelText('Grado v'));
    expectNoEnglish(container, 'explorer, minor degree');
    fireEvent.click(getByLabelText('F# mayor, 6 sostenidos (también Gb mayor)'));
    expectNoEnglish(container, 'explorer, F# major');
  });
});
```

Note on the guard: the word list is a safety net, not proof of a correct translation; the owner still reads the text. It contains whole words only, so Spanish words that merely start with the same letters (`Intervalo`, `Dominante`, `estable`, `Relativa`) do not match. If a test fails on a word that is legitimately part of Spanish prose or a proper name, report the exact word and context; do not delete the word from the list or weaken the check without reporting it.

- [ ] **Step 2: Run to verify failure**

Run: `npx vitest run src/app/index-html.test.ts src/app/spanish.test.tsx`
Expected: `index-html` FAILS (`lang="en"`). The Spanish guard should pass once Tasks 1-3 are done; if it fails, the failure message lists the English word and the place: fix the source text only if it is a real leftover (then it belongs to the task that missed it: report it as a finding, and fix it here in the file that owns the string).

- [ ] **Step 3: Implement**

In `index.html` change `<html lang="en">` to `<html lang="es">`. Fix any real English leftover that the guard finds (list each in the report with file and line).

- [ ] **Step 4: Run to verify pass**

Run: `npx vitest run`, `npx tsc --noEmit`, `npm run build`
Expected: the whole suite passes; tsc exit 0; build ok.

- [ ] **Step 5: Commit**

```bash
git add index.html src/app/index-html.test.ts src/app/spanish.test.tsx
git commit -m "test(ui): guard against English UI text and set the page language"
```
(also stage any file you had to fix for a leftover, and mention it in the report)

---

### Task 5: Verification and review (controller)

- [ ] **Step 1:** Run `npx vitest run`, `npx tsc --noEmit`, `npm run build`; record counts.
- [ ] **Step 2:** Start `npm run dev` (use the printed port; another process may hold 5173), confirm HTTP 200, stop only the process started. State that the visual result has not been seen.
- [ ] **Step 3: Owner acceptance (manual, owner only).** Open each of the three tabs and read every text, every button, every dropdown and every idea reason. Report any wording to change. Check in particular: "1 sostenido" vs "2 sostenidos", "1 bemol" vs "2 bemoles", "Primera inversión", "G mayor", "Cuerda 5 (B), traste 3" (hover or screen reader), the scale names, and the theory vocabulary.
- [ ] **Step 4:** Whole-branch review by a fresh most-capable reviewer against the spec, with attention to leftover English in places the guard cannot reach (title attribute, placeholder, `alt`, `title`, console-visible text, error boundaries) and to Spanish quality (agreement, accents, ordinals, punctuation `¿?`, «»). Fix confirmed issues test-first; record findings in the Progress log.

---

## Deferred (not in this plan)

- Solfège note names (Do Re Mi) and any language switch; translating `docs/`; Spanish developer error messages.
- The open content questions from the harmony review (double-sharp root names, minor-key numerals in the IV/V text, "tends to iii" for `viim7b5`, checking ideas against the course).
- Accessibility follow-ups carried over from earlier branches; Tauri shell and installer.

## Progress log

Append one line per event: date, task, status, and any error, correction or decision. Never delete lines.

| Date | Task | Status | Notes |
|------|------|--------|-------|
| 2026-10-19 | Plan | written | Baseline on `feat/key-harmony`: 20 test files, 401 tests passing |
| 2026-10-19 | Task 1 | done (2a79fbe) | Key names ("G mayor"), plural-aware signature wording, circle accessible names; review clean |
| 2026-10-19 | Task 2 | done (6c435f7) | Tabs, hint, controls, chord panel, tone list, fretboard names, 14 scale names; review clean |
| 2026-10-19 | Task 3 | done (b2a274c) | Harmony section, function labels, the 31 idea reasons and 5 explanation strings; texts verified byte-for-byte against the plan by script |
| 2026-10-19 | Task 4 | done (fec96fc, fix 4b009f3) | `lang="es"` and the no-English guard. Review found 2 Important: the scan used `textContent` (glues sibling elements, so whole-word matching failed on `dt`/`th`/`option` text) and the word list could not detect several old strings (`Guitar fretboard`, `Mode`, `Key information`, `Interval`...). Both were defects of this plan's own design. Fixed; the guard now has 28 English and 48 Spanish self-checks |
| 2026-10-19 | Final review (opus) | with fixes | 1 Important (content): "6.ª natural" contradicted the app's own "Menor natural" vocabulary. No leftover user-visible English, no regressions, no weakened tests |
| 2026-10-19 | Fix wave | done (e0d8865) | "6.ª natural" -> "6.ª mayor" in `minor-1-m6` and `minor-4-7` (spec updated to match); plural test at 7 accidentals (spec §7 gap); guard made plural-tolerant. Scoped re-review: all addressed. Suite 22 files / 504 tests, tsc exit 0 |
| 2026-10-19 | Task 5 | partly done | Suite, tsc and build done by the controller. Owner acceptance (reading every text in the browser) is pending; nobody has seen the visual result |

### Rulings made during execution

- Sonnet for implementers and reviewers, Opus for the final review; no separate worktree; this branch is stacked on three unmerged branches.
- The guard test was extended beyond the plan to click every degree and every idea (19 in a major key, 12 in a minor key) so all 31 reasons are scanned.
- The guard's word list and scan method were strengthened after review (text nodes joined by spaces; wider list; self-checks). Bare `note` is deliberately not in the list (Spanish subjunctive of "notar"); a lone English "Note" header would pass.
- Two owner-approved texts were corrected for accuracy ("6.ª natural" -> "6.ª mayor"), following the earlier precedent of the minor-key neighbours text.
- Wording preferences (below) are left to the owner; they are matters of taste, not errors.

### Questions for the owner (wording; collected from the final review)

1. "raíz" ("Nota raíz", "la raíz de V") vs "fundamental" ("Posición fundamental", "sin su fundamental"): pick one term.
2. "El v de la menor natural" can read as "A minor"; suggested "El v de la escala menor natural".
3. "Tiende a: estable, no necesita resolver" is ungrammatical ("tender a" + adjective); suggested "Estable: no necesita resolver" when there is no destination.
4. Mixed style "tercera mayor" and "3.ª" in the same reasons; suggested one style.
5. Phrases: "diatónica a la tonalidad" (suggested "propia de la tonalidad"), "actúa como una dominante" (suggested "como un acorde de dominante"), "comparte seis de las siete notas con la tonalidad" (suggested "con la tonalidad actual"), "lo mismo vale para VII" (suggested "lo mismo ocurre con VII"), "Borrar digitación" (suggested "Borrar acorde" or "Borrar notas").
6. The tablist label "Modo" collides with the musical "modo" (mayor/menor, dórico...); suggested "Secciones" or "Vista".
7. Still open from the harmony review: double-sharp root names (`F##dim7`), minor-key numerals in the IV/V text, the "tends to iii" for `viim7b5`, and checking every idea against the course.

### Deferred minors (not fixed)

- `keyText.ts` ternary comment; very long test lines; the exact-text test covers only 7 of 31 reasons (the rest were verified once by script, and the guard plus the owner's reading cover drift).
- Accessibility inherited from earlier branches: the circle's visible text for minor keys ("Em") is not part of its accessible name ("E menor, ..."); tab pattern; roving tabindex. Pronunciation of `F#`, `Bb`, `vii°` and `→` by Spanish screen readers is not controlled.
- The guard does not scan `title`/`alt`/`placeholder` (none exist today).
- Visual layout with the longer Spanish strings (table and tabs wrapping) has not been seen.
