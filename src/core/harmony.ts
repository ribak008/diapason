import { CHORD_TEMPLATES, ChordTone } from './chords';
import { intervalFromDegree } from './intervals';
import { KeyMode, getKey } from './keys';
import { PitchClass, parseNote, pitchClassOf, preferredNoteName, spellOnLetter } from './notes';

export type HarmonicFunction = 'tonic' | 'subdominant' | 'dominant';

export interface HarmonyChord {
  /** Spelled root plus the quality symbol, e.g. "G7". */
  readonly name: string;
  readonly quality: string;
  readonly root: string;
  readonly rootPitchClass: PitchClass;
  /** Ordered by degree number: 1, 3, 5, 7, 9, 11. */
  readonly tones: readonly ChordTone[];
}

export interface Idea extends HarmonyChord {
  readonly id: string;
  /** Numeral of the idea, e.g. "V7", "#I°7", "iv". */
  readonly label: string;
  readonly why: string;
  /** Where the chord tends to go, e.g. "I" or "ii, IV"; null means stable (stays home). */
  readonly tendsTo: string | null;
}

export interface DegreeInfo {
  readonly degree: number;
  readonly numeral: string;
  readonly note: string;
  /** Interval from the tonic, e.g. "M3" or "m3". */
  readonly interval: string;
  readonly function: HarmonicFunction;
  readonly triad: HarmonyChord;
  readonly seventh: HarmonyChord;
  readonly ideas: readonly Idea[];
}

interface Quality {
  readonly symbol: string;
  readonly intervals: readonly number[];
  readonly degrees: readonly string[];
}

/**
 * Chord qualities usable here: every detector template, plus `maj7#11` and `majb5`, which live only in this
 * module so chord detection stays unchanged.
 */
const QUALITIES: Readonly<Record<string, Quality>> = {
  ...Object.fromEntries(
    CHORD_TEMPLATES.map((t) => [
      t.id,
      { symbol: t.symbol, intervals: t.intervals, degrees: t.degrees },
    ]),
  ),
  'maj7#11': {
    symbol: 'maj7#11',
    intervals: [0, 4, 7, 11, 18],
    degrees: ['1', '3', '5', '7', '#11'],
  },
  majb5: {
    symbol: '(b5)',
    intervals: [0, 4, 6],
    degrees: ['1', '3', 'b5'],
  },
};

const degreeNumber = (degree: string): number => Number(degree.replace(/\D/g, ''));

/** Builds a chord on a spelled root; tones are spelled from the root and ordered by degree number. */
export function buildChord(rootName: string, quality: string): HarmonyChord {
  const spec = QUALITIES[quality];
  if (!spec) throw new Error(`Unknown chord quality: "${quality}"`);
  const rootPitchClass = parseNote(rootName);
  const tones = spec.intervals
    .map((semitones, i): ChordTone => {
      const degree = spec.degrees[i] as string;
      const pitchClass = pitchClassOf(rootPitchClass + semitones);
      return {
        note:
          spellOnLetter(rootName, degreeNumber(degree) - 1, pitchClass, 2) ??
          preferredNoteName(pitchClass),
        pitchClass,
        degree,
        interval: intervalFromDegree(degree),
      };
    })
    .sort((a, b) => degreeNumber(a.degree) - degreeNumber(b.degree));
  return { name: rootName + spec.symbol, quality, root: rootName, rootPitchClass, tones };
}

const TRIAD_QUALITIES = ['maj', 'min', 'dim', 'aug'] as const;
const SEVENTH_QUALITIES = ['maj7', 'm7', '7', 'm7b5', 'dim7'] as const;

/** The quality whose intervals match the stacked notes exactly. */
function qualityOf(
  rootPc: PitchClass,
  pitchClasses: readonly PitchClass[],
  candidates: readonly string[],
): string {
  const observed = new Set(pitchClasses.map((pc) => pitchClassOf(pc - rootPc)));
  const found = candidates.find((id) => {
    const intervals = (QUALITIES[id] as Quality).intervals;
    return intervals.length === observed.size && intervals.every((i) => observed.has(i));
  });
  if (!found) throw new Error('No chord quality matches the stacked thirds');
  return found;
}

const MAJOR_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'] as const;
const MINOR_NUMERALS = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'] as const;
const MAJOR_DEGREE_LABELS = ['1', '2', '3', '4', '5', '6', '7'] as const;
const MINOR_DEGREE_LABELS = ['1', '2', 'b3', '4', '5', 'b6', 'b7'] as const;
const FUNCTIONS: readonly HarmonicFunction[] = [
  'tonic',
  'subdominant',
  'tonic',
  'subdominant',
  'dominant',
  'tonic',
  'dominant',
];

interface IdeaSpec {
  readonly id: string;
  readonly degree: number;
  /** Chromatic shift of the degree's note: -1 flat, 0 none, +1 sharp. */
  readonly rootShift: -1 | 0 | 1;
  readonly quality: string;
  readonly label: string;
  readonly why: string;
  readonly tendsTo: string | null;
}

const MAJOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'major-1-maj7', degree: 1, rootShift: 0, quality: 'maj7', label: 'Imaj7', why: 'Añade la sensible sobre la tríada de tónica: un acorde de casa tranquilo, estable y con color de jazz.', tendsTo: null },
  { id: 'major-1-6', degree: 1, rootShift: 0, quality: '6', label: 'I6', why: 'Añade la 6.ª: un sonido dulce y resuelto para cerrar.', tendsTo: null },
  { id: 'major-1-7', degree: 1, rootShift: 0, quality: '7', label: 'I7', why: 'Una 7.ª menor convierte la tónica en la dominante de IV: color de blues que atrae hacia IV.', tendsTo: 'IV' },
  { id: 'major-1-passing-dim7', degree: 1, rootShift: 1, quality: 'dim7', label: '#I°7', why: 'Acorde disminuido de paso entre I y ii: sus notas avanzan por grados conjuntos hacia ii.', tendsTo: 'ii' },
  { id: 'major-1-aug', degree: 1, rootShift: 0, quality: 'aug', label: 'Iaug', why: 'Sube la 5.ª de la tríada de tónica un semitono, y esta sube hacia la 3.ª de IV: una tónica inquieta que empuja hacia IV.', tendsTo: 'IV' },
  { id: 'major-2-m7', degree: 2, rootShift: 0, quality: 'm7', label: 'ii7', why: 'El color de subdominante más habitual; ii7 → V7 → I es una de las progresiones más comunes de la música tonal.', tendsTo: 'V' },
  { id: 'major-2-7', degree: 2, rootShift: 0, quality: '7', label: 'II7', why: 'Dominante secundaria (el V de V): su tercera mayor es una nota cromática que sube hacia la raíz de V.', tendsTo: 'V' },
  { id: 'major-2-passing-dim7', degree: 2, rootShift: 1, quality: 'dim7', label: '#II°7', why: 'Acorde disminuido de paso entre ii y iii: sus notas avanzan por grados conjuntos hacia iii.', tendsTo: 'iii' },
  { id: 'major-3-m7', degree: 3, rootShift: 0, quality: 'm7', label: 'iii7', why: 'Parecido a la tónica pero más suave que I; comparte notas con I y V.', tendsTo: 'vi, IV' },
  { id: 'major-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Dominante secundaria (el V de vi): su tercera mayor es una nota cromática que sube hacia la raíz de vi.', tendsTo: 'vi' },
  { id: 'major-4-maj7', degree: 4, rootShift: 0, quality: 'maj7', label: 'IVmaj7', why: 'Más suave que un IV simple; se aleja de casa.', tendsTo: 'V, I' },
  { id: 'major-4-maj7-s11', degree: 4, rootShift: 0, quality: 'maj7#11', label: 'IVmaj7#11', why: 'La oncena de IV aparece como #11 y es una nota de la tonalidad, así que encaja sin chocar; una oncena natural chocaría con la tercera mayor.', tendsTo: 'V, I' },
  { id: 'major-4-minor', degree: 4, rootShift: 0, quality: 'min', label: 'iv', why: 'Prestado del modo menor paralelo: la 6.ª menor añade un color agridulce.', tendsTo: 'I' },
  { id: 'major-4-passing-dim7', degree: 4, rootShift: 1, quality: 'dim7', label: '#IV°7', why: 'Acorde disminuido de paso entre IV y V: sus notas avanzan por grados conjuntos hacia V.', tendsTo: 'V' },
  { id: 'major-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'La tercera mayor y la 7.ª menor forman un tritono que quiere resolver (la 3.ª sube a la tónica, la 7.ª baja a la 3.ª de I): la atracción más fuerte hacia I.', tendsTo: 'I' },
  { id: 'major-5-sus4', degree: 5, rootShift: 0, quality: 'sus4', label: 'Vsus4', why: 'Suspende la 3.ª con la 4.ª; mantiene la tensión y luego resuelve en el V simple.', tendsTo: 'V' },
  { id: 'major-5-aug', degree: 5, rootShift: 0, quality: 'aug', label: 'Vaug', why: 'Sube la 5.ª un semitono, y esta sube hacia la 3.ª de I: una dominante tensa y algo misteriosa.', tendsTo: 'I' },
  { id: 'major-5-9', degree: 5, rootShift: 0, quality: '9', label: 'V9', why: 'Añade la 9.ª para una dominante más llena y de sonido más jazzístico.', tendsTo: 'I' },
  { id: 'major-5-passing-dim7', degree: 5, rootShift: 1, quality: 'dim7', label: '#V°7', why: 'Acorde disminuido de paso entre V y vi: sus notas avanzan por grados conjuntos hacia vi.', tendsTo: 'vi' },
  { id: 'major-6-m7', degree: 6, rootShift: 0, quality: 'm7', label: 'vi7', why: 'El acorde de la relativa menor: un sustituto de la tónica más suave y más triste.', tendsTo: 'ii, IV' },
  { id: 'major-6-7', degree: 6, rootShift: 0, quality: '7', label: 'VI7', why: 'Dominante secundaria (el V de ii): su tercera mayor es una nota cromática que sube hacia la raíz de ii.', tendsTo: 'ii' },
  { id: 'major-7-m7b5', degree: 7, rootShift: 0, quality: 'm7b5', label: 'viim7b5', why: 'Semidisminuido: contiene la sensible y el tritono, así que actúa como una dominante.', tendsTo: 'I, iii' },
  { id: 'major-7-dim7', degree: 7, rootShift: 0, quality: 'dim7', label: 'vii°7', why: 'Séptima disminuida (una nota está prestada del modo menor paralelo): la dominante disfrazada, un V7b9 sin su fundamental.', tendsTo: 'I' },
];

const MINOR_IDEAS: readonly IdeaSpec[] = [
  { id: 'minor-1-m7', degree: 1, rootShift: 0, quality: 'm7', label: 'im7', why: 'El acorde de casa menor habitual, con un color suave.', tendsTo: null },
  { id: 'minor-1-m6', degree: 1, rootShift: 0, quality: 'm6', label: 'im6', why: 'Usa la 6.ª mayor en lugar de la 6.ª menor: una tónica menor con sabor dórico.', tendsTo: null },
  { id: 'minor-1-passing-dim7', degree: 1, rootShift: 1, quality: 'dim7', label: '#i°7', why: 'Acorde disminuido de paso entre i y ii°: sus notas avanzan por grados conjuntos hacia ii°.', tendsTo: 'ii°' },
  { id: 'minor-2-m7b5', degree: 2, rootShift: 0, quality: 'm7b5', label: 'iim7b5', why: 'El predominante clásico en menor: ii semidisminuido → V7 → i.', tendsTo: 'V' },
  { id: 'minor-3-maj7', degree: 3, rootShift: 0, quality: 'maj7', label: 'IIImaj7', why: 'La relativa mayor: una sección más luminosa dentro de la tonalidad menor.', tendsTo: 'VI, VII' },
  { id: 'minor-3-7', degree: 3, rootShift: 0, quality: '7', label: 'III7', why: 'Dominante secundaria (el V de VI): su 7.ª menor baja hacia la 3.ª de VI.', tendsTo: 'VI' },
  { id: 'minor-3-aug', degree: 3, rootShift: 0, quality: 'aug', label: 'IIIaug', why: 'Del menor armónico: su 5.ª aumentada es la sensible, que sube a la tónica de i, y todo el acorde conduce hacia i.', tendsTo: 'i' },
  { id: 'minor-3-passing-dim7', degree: 3, rootShift: 1, quality: 'dim7', label: '#III°7', why: 'Acorde disminuido de paso entre III y iv: sus notas avanzan por grados conjuntos hacia iv.', tendsTo: 'iv' },
  { id: 'minor-4-m7', degree: 4, rootShift: 0, quality: 'm7', label: 'ivm7', why: 'Color de subdominante; se aleja de i y regresa, o conduce a V.', tendsTo: 'V, i' },
  { id: 'minor-4-7', degree: 4, rootShift: 0, quality: '7', label: 'IV7', why: 'Un IV mayor con 7.ª menor, prestado del modo dórico (que tiene la 6.ª mayor).', tendsTo: 'i' },
  { id: 'minor-4-passing-dim7', degree: 4, rootShift: 1, quality: 'dim7', label: '#iv°7', why: 'Acorde disminuido de paso entre iv y v: sus notas avanzan por grados conjuntos hacia v.', tendsTo: 'v' },
  { id: 'minor-5-7', degree: 5, rootShift: 0, quality: '7', label: 'V7', why: 'Sube la 7.ª un semitono (menor armónica): la nueva sensible sube hacia la tónica.', tendsTo: 'i' },
  { id: 'minor-5-m7', degree: 5, rootShift: 0, quality: 'm7', label: 'vm7', why: 'El v de la menor natural: más suave, con menos atracción hacia i porque no tiene sensible.', tendsTo: 'i' },
  { id: 'minor-6-maj7', degree: 6, rootShift: 0, quality: 'maj7', label: 'VImaj7', why: 'Un acorde mayor cálido dentro de la tonalidad menor.', tendsTo: 'V, VII' },
  { id: 'minor-6-passing-dim7', degree: 6, rootShift: 1, quality: 'dim7', label: '#VI°7', why: 'Acorde disminuido de paso entre VI y VII: sus notas avanzan por grados conjuntos hacia VII.', tendsTo: 'VII' },
  { id: 'minor-7-7', degree: 7, rootShift: 0, quality: '7', label: 'VII7', why: 'La dominante subtónica: diatónica a la tonalidad, más suave que V; conduce a III o de vuelta a i.', tendsTo: 'III, i' },
  { id: 'minor-7-leading-dim7', degree: 7, rootShift: 1, quality: 'dim7', label: '#vii°7', why: 'Séptima disminuida de la sensible: contiene la 7.ª elevada, con una fuerte atracción hacia i.', tendsTo: 'i' },
];

/** Moves a spelled note by one semitone without a double accidental; falls back to a plain name. */
function shiftName(name: string, shift: -1 | 0 | 1): string {
  if (shift === 0) return name;
  if (shift === 1) {
    if (name.endsWith('b')) return name.slice(0, -1);
    if (!name.endsWith('#')) return `${name}#`;
  } else {
    if (name.endsWith('#')) return name.slice(0, -1);
    if (!name.endsWith('b')) return `${name}b`;
  }
  return preferredNoteName(parseNote(name) + shift);
}

function ideasFor(mode: KeyMode, degree: number, note: string): readonly Idea[] {
  return (mode === 'major' ? MAJOR_IDEAS : MINOR_IDEAS)
    .filter((spec) => spec.degree === degree)
    .map((spec) => ({
      ...buildChord(shiftName(note, spec.rootShift), spec.quality),
      id: spec.id,
      label: spec.label,
      why: spec.why,
      tendsTo: spec.tendsTo,
    }));
}

export function getDegrees(position: number, mode: KeyMode): readonly DegreeInfo[] {
  const key = getKey(position, mode); // throws on an invalid position
  const numerals = mode === 'major' ? MAJOR_NUMERALS : MINOR_NUMERALS;
  const labels = mode === 'major' ? MAJOR_DEGREE_LABELS : MINOR_DEGREE_LABELS;
  const pitchClasses = key.notes.map(parseNote);
  return key.notes.map((note, i): DegreeInfo => {
    const stack = (offsets: readonly number[]) =>
      offsets.map((offset) => pitchClasses[(i + offset) % 7] as PitchClass);
    const rootPc = pitchClasses[i] as PitchClass;
    return {
      degree: i + 1,
      numeral: numerals[i] as string,
      note,
      interval: intervalFromDegree(labels[i] as string),
      function: FUNCTIONS[i] as HarmonicFunction,
      triad: buildChord(note, qualityOf(rootPc, stack([0, 2, 4]), TRIAD_QUALITIES)),
      seventh: buildChord(note, qualityOf(rootPc, stack([0, 2, 4, 6]), SEVENTH_QUALITIES)),
      ideas: ideasFor(mode, i + 1, note),
    };
  });
}

export interface KeyExplanation {
  readonly dominant: string;
  readonly subdominant: string;
  readonly neighbours: string;
  /** Extra note shown only for minor keys. */
  readonly minorAddition: string | null;
}

const SHARED_EXPLANATION: Pick<KeyExplanation, 'dominant' | 'subdominant'> = {
  dominant:
    'Crea tensión. Contiene la sensible (la 7.ª nota de la tonalidad; en menor, la 7.ª elevada) y, como V7, un tritono; ambos piden resolver a I. V → I suele ser el movimiento más fuerte y conclusivo.',
  subdominant:
    'Se aleja suavemente de casa, sin la urgencia de V. IV → I (la cadencia plagal, o «amén») se siente como un regreso suave; IV → V prepara la llegada a la dominante.',
};

const NEIGHBOURS: Readonly<Record<KeyMode, string>> = {
  major:
    'Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. V sube la 4.ª un semitono; IV baja la 7.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en I, IV y V.',
  minor:
    'Cada tonalidad vecina en el círculo comparte seis de las siete notas con la tonalidad y cambia solo una. v sube la 6.ª un semitono; iv baja la 2.ª. Por eso pasar a ellas suena natural y por eso tantas canciones viven en i, iv y v.',
};

const MINOR_ADDITION =
  'En menor natural el acorde v es menor y no tiene sensible, así que su atracción hacia i es débil (lo mismo vale para VII). Subir la 7.ª para formar un V mayor o un V7 devuelve la resolución fuerte.';

export function explanationFor(mode: KeyMode): KeyExplanation {
  return {
    ...SHARED_EXPLANATION,
    neighbours: NEIGHBOURS[mode],
    minorAddition: mode === 'minor' ? MINOR_ADDITION : null,
  };
}
