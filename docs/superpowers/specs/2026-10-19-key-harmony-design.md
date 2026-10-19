# Key Harmony (degrees, chords and ideas): Design Spec

Date: 2026-10-19
Status: Draft for owner review. The musical content in section 5 needs the owner's check.
Parent specs: `2026-10-19-key-explorer-design.md` (this piece extends the Key explorer tab) and `2026-10-19-diapason-design.md`.
Branch: `feat/key-harmony`, created from `feat/key-explorer` (not yet merged); stack order is `feat/ui-and-chord-tones` -> `feat/key-explorer` -> `feat/key-harmony`.

## 1. Purpose

In the Key explorer tab, after choosing a key, let the owner study its harmony: the interval of each of the seven notes, the chord that belongs to each degree, concrete ideas for altering or enriching those chords (7th, maj7, aug, dis, 9, #11...), and an explanation of what the dominant (V) and the subdominant (IV) are for. Chords and ideas can be drawn on the fretboard.

- **User:** the owner only; personal study tool.
- **Success criteria:**
  1. A table lists the seven degrees of the selected key with: roman numeral, note, interval from the tonic, harmonic function, diatonic triad and diatonic seventh chord.
  2. Choosing a degree lists its ideas; each idea shows its name in the key, its notes (note, degree, interval), the reason it is worth trying and where it tends to go.
  3. Choosing a triad, a seventh chord or an idea draws that chord's notes on the fretboard (every position of each note; the chord root distinct), using the existing label selector; otherwise the fretboard keeps showing the seven notes of the key.
  4. A fixed text block explains what IV and V are for and why neighbouring keys on the circle are close.
  5. Chord names and notes are computed by the engine (never typed by hand) and covered by automated tests for all 24 keys.

## 2. Decisions (owner, 2026-10-19)

| # | Decision | Reason |
|---|----------|--------|
| H1 | Both major and natural-minor keys get the full table and ideas | The explorer already offers both; a half-empty minor tab would be misleading |
| H2 | Chord notes are computed; only the reasons and "tends to" text are hand-written | Limits the risk of wrong content to prose the owner can read |
| H3 | Selecting a chord or idea draws it on the fretboard, all positions of its notes | Reuses the existing fretboard; no playable voicings in this piece |
| H4 | Ideas live in one data table, separate from the chord detector's templates | Adding qualities for ideas must not change chord detection results |
| H5 | The reasons are rules of thumb, shown as options to try, not laws | Honest framing; the owner should compare them with the course material |

## 3. Scope

### In scope
- `src/core/harmony.ts` (degrees, diatonic chords, ideas, explanations) with tests.
- A degree table, an idea list, a chord detail and the IV/V explanation inside `KeyExplorer`.
- Drawing a chosen chord on the fretboard.

### Out of scope
Audio; playable voicings and fingerings; a free builder for 9ths, 11ths and 13ths (only the specific ideas listed below); harmonic and melodic minor as selectable keys; modes; saving state.

## 4. Core: `src/core/harmony.ts` (pure, no React or DOM)

```ts
export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface HarmonyChord {
  readonly name: string;            // "G7" (spelled root + symbol)
  readonly quality: string;         // template id, e.g. "7"
  readonly root: string;            // spelled root, e.g. "G"
  readonly rootPitchClass: PitchClass;
  readonly tones: readonly ChordTone[]; // note, pitchClass, degree, interval (same shape as chord detection)
}

export interface DegreeInfo {
  readonly degree: number;          // 1..7
  readonly numeral: string;         // major: I ii iii IV V vi vii°; minor: i ii° III iv v VI VII
  readonly note: string;            // spelled, from the key
  readonly interval: string;        // from the tonic: J1 M2 M3 J4 J5 M6 M7 (major); J1 M2 m3 J4 J5 m6 m7 (minor)
  readonly function: HarmonicFunction;
  readonly triad: HarmonyChord;
  readonly seventh: HarmonyChord;
  readonly ideas: readonly Idea[];
}

export interface Idea extends HarmonyChord {
  readonly id: string;
  readonly label: string;           // numeral of the idea, e.g. "V7", "#I°7", "iv"
  readonly why: string;
  readonly tendsTo: string | null;  // e.g. "I" or "ii, IV"; null = stable, stays home
}

export function getDegrees(position: number, mode: KeyMode): readonly DegreeInfo[]; // throws on invalid position
export function explanationFor(mode: KeyMode): { dominant: string; subdominant: string; neighbours: string };
```

- **Diatonic chords** are built by stacking thirds on the key's notes (degree n, n+2, n+4, and n+6 for the seventh). Their quality comes from matching the stacked intervals against `CHORD_TEMPLATES`; the name is the spelled root plus the template symbol.
  - Major triads: maj, min, min, maj, maj, min, dim. Sevenths: maj7, m7, m7, maj7, 7, m7, m7b5.
  - Natural minor triads: min, dim, maj, min, min, maj, maj. Sevenths: m7, m7b5, maj7, m7, m7, maj7, 7.
- **Function:** major: I tonic, ii subdominant, iii tonic, IV subdominant, V dominant, vi tonic, vii dominant. Natural minor: i tonic, ii subdominant, III tonic, iv subdominant, v dominant, VI tonic, VII dominant.
- **Idea chords:** each idea is `{ degree, rootShift (-1 | 0 | +1), quality, label, why, tendsTo }`. The root is the key note of that degree moved by `rootShift` semitones and spelled with a sharp or flat; if that needs a double accidental (for example +1 on F# in F# major) the root falls back to `preferredNoteName`. Tones are spelled from the chord root with the same letter-step rule as chord detection (`spellOnLetter`).
- **Qualities used by ideas:** the existing templates `maj`, `min`, `dim`, `aug`, `sus4`, `6`, `m6`, `7`, `maj7`, `m7`, `m7b5`, `dim7`, `9`, plus ONE new quality local to this module: `maj7#11` (intervals 0, 4, 7, 11, 18; degrees 1, 3, 5, 7, #11). `intervalFromDegree` gains `'#11' -> 'aug11'`. `CHORD_TEMPLATES` and chord detection are not changed.

## 5. Content for review (the owner should check this section)

Examples use C major and A minor; the app computes the same for every key. "Tends to" is where the chord commonly goes next. All reasons are rules of thumb.

### Major keys (example: C major)

| Degree | Idea (label) | In C | Why try it | Tends to |
|---|---|---|---|---|
| I | Imaj7 | Cmaj7 | Adds the leading tone on top of the tonic triad: a calm, stable, jazzy home chord | stable |
| I | I6 | C6 | Adds the 6th: a sweet, resolved closing sound | stable |
| I | I7 | C7 | A flat 7th turns the tonic into the dominant of IV: bluesy colour that pulls toward IV | IV |
| I | #I°7 (root raised a semitone) | C#dim7 | Passing diminished chord between I and ii: its notes move by step into ii | ii |
| ii | ii7 | Dm7 | The usual subdominant colour; ii7 -> V7 -> I is one of the most common progressions in tonal music | V |
| ii | II7 | D7 | Secondary dominant (the V of V): its F# is a chromatic note that pulls up to G | V |
| iii | iii7 | Em7 | Tonic-like but softer than I; shares notes with I and V | vi, IV |
| iii | III7 | E7 | Secondary dominant (the V of vi): its G# pulls up to A | vi |
| IV | IVmaj7 | Fmaj7 | Softer than a plain IV; moves away from home | V, I |
| IV | IVmaj7#11 | Fmaj7#11 | The 11th of IV appears as #11 (here B) and is a note of the key, so it fits without clashing; a natural 11th would clash with the major third | V, I |
| IV | iv (minor, borrowed) | Fm | Borrowed from the parallel minor: the flat 6th (Ab) adds a bittersweet colour | I |
| V | V7 | G7 | The 3rd and the flat 7th (B and F) form a tritone that wants to resolve to C and E: the strongest pull to I | I |
| V | Vsus4 | Gsus4 | Suspends the third with the 4th; keeps tension, then resolves to the plain V | V |
| V | Vaug | Gaug | Raises the 5th (D to D#), which rises to the third of I (E): a tense, slightly mysterious dominant | I |
| V | V9 | G9 | Adds the 9th for a fuller, jazzier dominant | I |
| vi | vi7 | Am7 | The relative minor chord: a softer, sadder tonic substitute | ii, IV |
| vi | VI7 | A7 | Secondary dominant (the V of ii): its C# pulls up to D | ii |
| vii | viim7b5 | Bm7b5 | Half-diminished: contains the leading tone and the tritone, so it acts like a dominant | I, iii |
| vii | vii°7 (borrowed) | Bdim7 | Fully diminished seventh (its Ab is borrowed): the dominant in disguise, a G7b9 without its root | I |

### Natural minor keys (example: A minor)

| Degree | Idea (label) | In Am | Why try it | Tends to |
|---|---|---|---|---|
| i | im7 | Am7 | The standard minor home chord with a soft colour | stable |
| i | im6 | Am6 | Raises the 6th (F to F#): a Dorian-flavoured minor tonic | stable |
| ii | iim7b5 | Bm7b5 | The classic minor pre-dominant: ii half-diminished -> V7 -> i | V |
| III | IIImaj7 | Cmaj7 | The relative major: a brighter section inside the minor key | VI, VII |
| III | III7 | C7 | Secondary dominant (the V of VI): its Bb pulls down to A | VI |
| iv | ivm7 | Dm7 | Subdominant colour; moves away from i and returns, or leads to V | V, i |
| iv | IV7 | D7 | A major IV with a flat 7th, borrowed from the Dorian mode (raised 6th, F#) | i |
| v | V7 | E7 | Raises the 7th (G to G#): the harmonic-minor dominant; G# is the leading tone that pulls to A | i |
| v | vm7 | Em7 | The natural-minor v: softer, with less pull to i because it has no leading tone | i |
| VI | VImaj7 | Fmaj7 | A warm major chord inside the minor key | V, VII |
| VII | VII7 | G7 | The "subtonic" dominant: diatonic to the key, softer than V; leads to III or back to i | III, i |
| VII | #vii°7 (root raised a semitone) | G#dim7 | Leading-tone diminished seventh: contains the raised 7th (G#), with a strong pull to i | i |

### Fixed explanation text (shown in the Key explorer)

- **Dominant (V):** "Creates tension. It contains the leading tone (the 7th of the key; in minor, the raised 7th) and, as V7, a tritone; both want to resolve to I. V -> I is usually the strongest, most final movement."
- **Subdominant (IV):** "Moves away from home gently, without the urgency of V. IV -> I (the plagal, or 'amen', cadence) feels like a soft return; IV -> V builds toward the dominant."
- **Why the neighbours are close:** "Each neighbour on the circle shares six of the seven notes with the key and changes only one. V raises the 4th a semitone; IV lowers the 7th. That is why moving to them sounds natural, and why so many songs live on I, IV and V."
- **Why the neighbours are close, minor keys (correction found in review, 2026-10-19):** the major text above is only true for major keys. For minor keys the app says: "Each neighbour on the circle shares six of the seven notes with the key and changes only one. v raises the 6th a semitone; iv lowers the 2nd. That is why moving to them sounds natural, and why so many songs live on i, iv and v." (Example: A minor to E minor changes F to F#, the 6th; A minor to D minor changes B to Bb, the 2nd.)
- **Minor-key addition:** "In natural minor the v chord is minor and has no leading tone, so its pull to i is weak (the same goes for VII). Raising the 7th to make a major V or V7 restores the strong resolution."

## 6. UI

Inside the Key explorer tab, below the existing circle and key panel:

- **IV and V explanation:** a section with the fixed text above (the minor-key addition only for minor keys).
- **Degree table:** one row per degree: numeral, note, interval, function, triad, seventh chord. Rows are buttons; the chosen degree is marked with `aria-pressed`. The triad and seventh cells are buttons too.
- **Ideas list** for the chosen degree: each item is a button showing the label, the name in the key, "tends to", and its reason.
- **Chord detail** for the chosen chord: name, and a tone row per note with note name, degree and interval (same look as the chord detector's panel).
- **Fretboard:** with a chord chosen, every position of its notes is marked, the chord root distinct; labels follow the existing selector (names = spelled notes; degrees and intervals are relative to the chord root). With no chord chosen, the seven notes of the key as today. A "Back to the key" control clears the chord.
- **State:** the chosen chord is local to the explorer and clears when the key changes. Styling follows the existing tokens.

## 7. Testing (strict TDD)

- **Core:** `getDegrees` for all 12 positions and both modes against explicit tables: numerals, notes, intervals, functions, triad and seventh quality ids (the lists in section 4), and chord names for C major, G major, F# major (its vii° triad must be `E#dim`, spelled on E#), A minor and D# minor. Every idea of every key: its chord tones match the formula of its quality and are spelled from its root; ideas for C major and A minor produce exactly the "In C" and "In Am" chords in section 5; ideas with `rootShift` in F# major use the `preferredNoteName` fallback without throwing. `intervalFromDegree('#11')` returns `aug11`. `CHORD_TEMPLATES` is unchanged and chord detection results do not change (the existing suite passes untouched).
- **Component:** the degree table renders 7 rows; clicking a degree lists its ideas; clicking an idea shows its tones and draws exactly its pitch classes on the fretboard with only the root carrying the `root` class; "Back to the key" restores the seven key notes; changing the key clears the chosen chord; the explanation texts are present and the minor addition appears only in minor keys.

## 8. Open items

1. **Owner review of section 5** (the reasons, the "tends to" notes and the choice of ideas) is required before implementation. Corrections are cheap now.
2. Visual result has not been seen by anyone until the owner runs the app (also pending for the two earlier branches).
3. Three branches are stacked and unmerged; integration order matters.

## 9. Roadmap after this piece (not in scope)

A free chord-extension builder (7th, aug, dis, 9, 11, 13 on any chord); the triad explorer on adjacent string sets from the owner's course videos; playable voicings; Tauri shell and installer.
